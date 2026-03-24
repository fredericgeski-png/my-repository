from langchain.callbacks.base import BaseCallbackHandler
from typing import Any, Dict, List
from .kinetic_monitor import KineticMonitor

class KineticCallbackHandler(BaseCallbackHandler):
    def __init__(self, agent_id: str, monitor: KineticMonitor = None):
        self.agent_id = agent_id
        self.monitor = monitor or KineticMonitor()
        self.tools_used = []
        self.messages = []

    def on_tool_start(self, serialized: Dict[str, Any], input_str: str, **kwargs: Any) -> Any:
        self.tools_used.append(serialized.get("name"))

    def on_llm_end(self, response: Any, **kwargs: Any) -> Any:
        for generation in response.generations:
            for message in generation:
                self.messages.append(message.text)
                
        # Send telemetry on LLM step completion
        self.monitor._send_telemetry(
            agent_id=self.agent_id,
            state={"step": "llm_end"},
            messages=self.messages,
            tools_used=self.tools_used
        )
        # Reset for next step
        self.tools_used = []
        self.messages = []
