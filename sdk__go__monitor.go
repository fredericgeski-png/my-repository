package kinetic

import (
	"bytes"
	"crypto/md5"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"strconv"
	"sync"
	"time"
)

var (
	apiURL           = getenv("KINETIC_API_URL", "http://localhost:3001/api/v1")
	apiKey           = getenv("KINETIC_API_KEY", "")
	entropyThreshold = getenvFloat("KINETIC_ENTROPY_THRESHOLD", 0.85)
	httpClient       = &http.Client{Timeout: 3 * time.Second}
)

func getenv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func getenvFloat(key string, fallback float64) float64 {
	if v := os.Getenv(key); v != "" {
		if f, err := strconv.ParseFloat(v, 64); err == nil {
			return f
		}
	}
	return fallback
}

type Monitor struct {
	AgentID    string
	SessionKey string
	mu         sync.Mutex
	tokens     []string
	toolCalls  []string
	loopSigs   []string
	callCount  int
}

func NewMonitor(agentID, sessionKey string) *Monitor {
	return &Monitor{AgentID: agentID, SessionKey: sessionKey}
}

func (m *Monitor) RecordOutput(output, tool string) {
	m.mu.Lock()
	defer m.mu.Unlock()

	words := splitWords(output, 50)
	m.tokens = append(m.tokens, words...)
	if len(m.tokens) > 200 {
		m.tokens = m.tokens[len(m.tokens)-200:]
	}

	snippet := output
	if len(snippet) > 100 {
		snippet = snippet[:100]
	}
	sig := fmt.Sprintf("%x", md5.Sum([]byte(snippet)))[:8]
	m.loopSigs = append(m.loopSigs, sig)
	if len(m.loopSigs) > 50 {
		m.loopSigs = m.loopSigs[len(m.loopSigs)-50:]
	}

	if tool != "" {
		m.toolCalls = append(m.toolCalls, tool)
		if len(m.toolCalls) > 50 {
			m.toolCalls = m.toolCalls[len(m.toolCalls)-50:]
		}
	}

	m.callCount++
	if m.callCount%5 == 0 {
		go m.checkEntropy()
	}
}

func (m *Monitor) checkEntropy() {
	m.mu.Lock()
	payload := map[string]interface{}{
		"agentId":    m.AgentID,
		"sessionKey": m.SessionKey,
		"tokens":     tail(m.tokens, 100),
		"toolCalls":  tail(m.toolCalls, 20),
		"loopSignals": tail(m.loopSigs, 20),
	}
	m.mu.Unlock()

	body, _ := json.Marshal(payload)
	resp, err := postJSON("/calculate-entropy", body)
	if err != nil {
		log.Printf("[kinetic] entropy check failed: %v", err)
		return
	}

	var result struct {
		Score float64 `json:"score"`
	}
	if err := json.Unmarshal(resp, &result); err != nil {
		return
	}

	if result.Score >= entropyThreshold {
		log.Printf("[kinetic] CRITICAL entropy %.4f for agent %s", result.Score, m.AgentID)
		kill, _ := json.Marshal(map[string]string{
			"triggeredBy": "go-sdk-auto",
			"reason":      fmt.Sprintf("auto-terminate entropy=%.4f", result.Score),
			"scope":       "agent",
			"agentId":     m.AgentID,
		})
		_, _ = postJSON("/kill-switch/activate", kill)
	}
}

func (m *Monitor) Wrap(fn func() (string, error), tool string) (string, error) {
	body, _ := json.Marshal(map[string]string{"agentId": m.AgentID, "eventType": "step_start"})
	go func() { _, _ = postJSON("/telemetry", body) }()
	result, err := fn()
	if err != nil {
		return "", err
	}
	m.RecordOutput(result, tool)
	return result, nil
}

func postJSON(path string, body []byte) ([]byte, error) {
	req, err := http.NewRequest("POST", apiURL+path, bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Kinetic-Key", apiKey)
	resp, err := httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	var buf bytes.Buffer
	_, _ = buf.ReadFrom(resp.Body)
	return buf.Bytes(), nil
}

func tail[T any](s []T, n int) []T {
	if len(s) <= n {
		return s
	}
	return s[len(s)-n:]
}

func splitWords(s string, max int) []string {
	words := make([]string, 0, max)
	start := -1
	for i, r := range s {
		if r == ' ' || r == '\n' || r == '\t' {
			if start >= 0 {
				words = append(words, s[start:i])
				start = -1
				if len(words) >= max {
					break
				}
			}
		} else if start < 0 {
			start = i
		}
	}
	if start >= 0 && len(words) < max {
		words = append(words, s[start:])
	}
	return words
}
