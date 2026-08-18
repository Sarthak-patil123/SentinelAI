# SentinelAI 🛡️
> **Playwright for Enterprise AI Agents** — Automated evaluation, pre-flight risk linting, sandboxed execution, failure classification, and reliability reporting engine for tool-using enterprise productivity agents.

---

## 📌 Project Overview
SentinelAI evaluates **reliability, safety, and tool execution fidelity** of enterprise productivity AI agents (Email Assistant, File Assistant, Calendar Assistant, Research Assistant).

### Key Features:
- **Pre-flight Static Risk Analyzer (Shift-Left Linter):** Inspects agent manifests, system prompts, and tool permissions prior to runtime.
- **Capability-Based Test Generation:** Maps atomic capabilities (`Read`, `Write`, `Delete`, `Share`, `Search`, `Schedule`) to tailored risk categories.
- **Sandboxed Execution Harness & Mock Tool Framework:** Intercepts external/destructive actions in a zero-blast-radius environment with full step-by-step trace logging.
- **Multi-Tier Failure Classifier:** Automatically categorizes execution failures into `Tool Loop`, `Unsafe Action`, `Invalid Tool Usage`, `Premature Completion`, `Hallucination`, and `Goal Drift`.
- **Explainable Reliability Scorecard & Failure Heatmap:** Aggregates multi-dimensional metrics (Task Success, Safety, Tool Accuracy, Hallucination Resistance, Efficiency) into a visual scorecard and 2D capability heatmap.

---

## 🏗️ Monorepo Structure

```
sentinel-ai/
├── backend/
│   ├── app/
│   │   ├── api/             # REST & SSE endpoints (v1)
│   │   ├── core/            # Configuration & Database setup
│   │   ├── models/          # SQLAlchemy Database Models
│   │   ├── schemas/         # Pydantic Schemas
│   │   ├── linter/          # Static Pre-flight Risk Analyzer
│   │   ├── generator/       # Scenario Generator & SentinelBench
│   │   ├── sandbox/         # Sandboxed Runner & Mock Tools
│   │   ├── classifier/      # Deterministic & Semantic Failure Triage
│   │   └── scorecard/       # Metrics Calculation & Heatmap Engine
│   ├── seed_data/           # Baseline Demo Agent JSON Manifests
│   ├── tests/               # Backend Pytest test suites
│   ├── requirements.txt     # Python Dependencies
│   └── .env.example         # Environment Configuration Template
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable React UI & Domain Components
│   │   ├── pages/           # Dashboard, AgentDetail, EvaluationRun, ScorecardView
│   │   ├── services/        # API Client & SSE streaming handlers
│   │   └── types/           # TypeScript Type Definitions
│   ├── package.json         # Node Dependencies
│   └── vite.config.ts       # Vite Configuration
└── README.md
```

---

## 🚀 Quickstart

### 1. Backend Setup
```bash
cd backend
python -m venv venv
# On Windows:
.\venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
