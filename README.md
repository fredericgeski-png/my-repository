# Kinetic - Agent Integrity Monitor

Kinetic is a lightweight, self-hostable monitoring solution for AI Agents (alternative to LangSmith / AgentOps).
It features real-time entropy tracking, kill-switch capabilities, and a seamless free-to-pro upgrade system.

## Setup Instructions

1. Clone the repository
2. Install dependencies: `npm install`
3. Setup the database:
   - Copy `.env.example` to `.env` and fill in your details
   - Run migrations: `npm run db:push`
4. Start the application:
   - Development: `npm run dev`
   - Production: `npm run build && npm start`

## Docker Deployment (Self-Hosted)

We provide a lightweight Docker setup for self-hosting.

### Build and Run

```bash
docker-compose up -d --build
```

### Environment Variables

Ensure you have a `.env` file in the root directory before running Docker. Required variables:
- `DATABASE_URL`
- `JWT_SECRET`

## SDK Wrappers

You can easily integrate Kinetic into your existing Python or Node.js agent workflows. See the `sdk/` directory for minimal viable wrappers.

### Python (LangChain)

```python
from kinetic_monitor import KineticMonitor
from langchain_callback import KineticCallbackHandler

monitor = KineticMonitor(api_key="your_api_key")
callback = KineticCallbackHandler(agent_id="agent_123", monitor=monitor)

# Use callback in your LangChain agent execution
```

### Node.js

```javascript
const { wrapAgent, KineticMonitor } = require('./sdk/nodejs/kinetic_monitor');

const monitor = new KineticMonitor({ apiKey: "your_api_key" });

class MyAgent {
  @wrapAgent('agent_123', monitor)
  async runTask(input) {
    // Agent logic here
  }
}
```
