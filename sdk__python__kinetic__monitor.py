"""
Kinetic Integrity Monitor — Python SDK
pip install kinetic-integrity-sdk
Supports: CrewAI, LangChain, or any callable agent
"""
from __future__ import annotations

import hashlib
import json
import os
import time
import uuid
from collections import deque
from dataclasses import dataclass, field
from functools import wraps
from typing import Any, Callable, Deque, List, Optional
from urllib.request import urlopen, Request as URLRequest
from urllib.error import URLError

KINETIC_API_URL = os.getenv("KINETIC_API_URL", "http://localhost:3001/api/v1")
KINETIC_API_KEY = os.getenv("KINETIC_API_KEY", "")
ENTROPY_THRESHOLD = float(os.getenv("KINETIC_ENTROPY_THRESHOLD", "0.85"))

_offline_queue: Deque[dict] = deque(maxlen=500)


def _post(path: str, payload: dict) -> Optional[dict]:
    url = f"{KINETIC_API_URL}{path}"
    body = json.dumps(payload).encode()
    req = URLRequest(url, data=body, headers={
        "Content-Type": "application/json",
        "X-Kinetic-Key": KINETIC_API_KEY,
    })
    try:
        with urlopen(req, timeout=3) as resp:
            return json.loads(resp.read())
    except URLError:
        _offline_queue.append({"path": path, "payload": payload})
        return None


def _flush_offline_queue():
    while _offline_queue:
        item = _offline_queue.popleft()
        if _post(item["path"], item["payload"]) is None:
            _offline_queue.appendleft(item)
            break


@dataclass
class AgentTracker:
    agent_id: str
    session_key: str = field(default_factory=lambda: str(uuid.uuid4()))
    _tokens: List[str] = field(default_factory=list)
    _tool_calls: List[str] = field(default_factory=list)
    _loop_signals: List[str] = field(default_factory=list)
    _call_count: int = 0

    def record_output(self, output: Any, tool: Optional[str] = None):
        text = str(output)
        self._tokens = (self._tokens + text.split()[:50])[-200:]
        sig = hashlib.md5(text[:100].encode()).hexdigest()[:8]
        self._loop_signals = (self._loop_signals + [sig])[-50:]
        if tool:
            self._tool_calls = (self._tool_calls + [tool])[-50:]
        self._call_count += 1
        if self._call_count % 5 == 0:
            self._check_entropy()

    def _check_entropy(self):
        result = _post("/calculate-entropy", {
            "agentId": self.agent_id,
            "sessionKey": self.session_key,
            "tokens": self._tokens[-100:],
            "toolCalls": self._tool_calls[-20:],
            "loopSignals": self._loop_signals[-20:],
        })
        if result and result.get("score", 0) >= ENTROPY_THRESHOLD:
            print(f"[kinetic] CRITICAL entropy {result['score']} for {self.agent_id}")
            _post("/kill-switch/activate", {
                "triggeredBy": "sdk-auto",
                "reason": f"Auto-terminate: entropy {result['score']}",
                "scope": "agent",
                "agentId": self.agent_id,
            })
            raise RuntimeError(f"[kinetic] Agent {self.agent_id} auto-terminated (entropy={result['score']})")


def wrap_agent(agent_fn: Callable, agent_id: Optional[str] = None) -> Callable:
    """Wrap any callable agent function with Kinetic monitoring."""
    _id = agent_id or f"agent-{uuid.uuid4().hex[:8]}"
    tracker = AgentTracker(agent_id=_id)

    @wraps(agent_fn)
    def wrapper(*args, **kwargs):
        _post("/telemetry", {"agentId": _id, "eventType": "agent_call_start"})
        start = time.monotonic()
        result = agent_fn(*args, **kwargs)
        tracker.record_output(result)
        _post("/telemetry", {"agentId": _id, "eventType": "agent_call_end",
                              "data": {"elapsed_s": round(time.monotonic() - start, 3)}})
        _flush_offline_queue()
        return result
    return wrapper


def wrap_crewai_agent(crew_instance: Any, agent_id: str = "crewai-agent") -> Any:
    """One-line CrewAI monitoring: crew = wrap_crewai_agent(Crew(...))"""
    tracker = AgentTracker(agent_id=agent_id)
    original = crew_instance.kickoff

    @wraps(original)
    def patched(*args, **kwargs):
        _post("/telemetry", {"agentId": agent_id, "eventType": "crew_kickoff"})
        result = original(*args, **kwargs)
        tracker.record_output(result)
        _flush_offline_queue()
        return result

    crew_instance.kickoff = patched
    return crew_instance


# ── LangChain callback (optional, requires langchain) ────────────────────────
try:
    from langchain.callbacks.base import BaseCallbackHandler

    class KineticCallbackHandler(BaseCallbackHandler):
        """Drop-in LangChain callback handler."""

        def __init__(self, agent_id: str = "langchain-agent"):
            super().__init__()
            self.tracker = AgentTracker(agent_id=agent_id)
            self._current_tool: Optional[str] = None

        def on_llm_start(self, serialized, prompts, **kw):
            _post("/telemetry", {"agentId": self.tracker.agent_id, "eventType": "llm_start",
                                  "data": {"preview": (prompts[0] if prompts else "")[:200]}})

        def on_llm_end(self, response, **kw):
            for gl in response.generations:
                for g in gl:
                    self.tracker.record_output(getattr(g, "text", str(g)))

        def on_llm_error(self, error, **kw):
            _post("/telemetry", {"agentId": self.tracker.agent_id, "eventType": "llm_error",
                                  "data": {"error": str(error)[:400]}})

        def on_tool_start(self, serialized, input_str, **kw):
            self._current_tool = serialized.get("name", "unknown")

        def on_tool_end(self, output, **kw):
            self.tracker.record_output(output, tool=self._current_tool or "unknown")

        def on_agent_finish(self, finish, **kw):
            _post("/telemetry", {"agentId": self.tracker.agent_id, "eventType": "agent_finish",
                                  "data": {"output": str(finish.return_values)[:500]}})

except ImportError:
    pass
