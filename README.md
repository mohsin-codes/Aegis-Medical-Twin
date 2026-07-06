# Aegis — Medical Digital Twin

> **AI-powered multi-agent system** for real-time glucose prediction and insulin intervention simulation.

[![Python](https://img.shields.io/badge/Python-3.11-blue)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-green)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-blue)](https://react.dev)
[![LangGraph](https://img.shields.io/badge/LangGraph-orchestration-purple)](https://langchain-ai.github.io/langgraph)
[![Docker](https://img.shields.io/badge/Docker-Compose-blue)](https://docs.docker.com/compose)

---

## Overview

Aegis is a **Kaggle × Google Agentic AI Capstone Project** demonstrating cutting-edge multi-agent design patterns:

- **A2A** (Agent-to-Agent) communication protocol
- **MCP** (Model Context Protocol) tool use
- **LangGraph** stateful workflow orchestration

The system ingests physiological glucose readings, maintains a per-patient **Digital Twin**, simulates insulin adjustment scenarios ("what if I take 2 more units?"), and explains the outcome in natural language.

> ⚠️ **Medical Disclaimer:** Aegis does **not** diagnose disease or administer insulin. All outputs are advisory and require human clinician review.

---

## Features

- 🧠 **Multi-Agent Orchestration** via LangGraph StateGraph
- 🩺 **Role-Based Access** — Patient, Doctor, Admin dashboards
- 📊 **Real-Time Digital Twin** — live glucose state per patient
- ⚗️ **Intervention Simulator** — "what if" insulin scenario modeling
- 📝 **Natural Language Explanations** with MCP analytics tool enrichment
- 🗄️ **Persistent Memory** — PostgreSQL primary store + Redis cache
- 🔐 **Dual-mode Auth** — local JWT (demo) + Auth0 (production)
- 🐳 **One-command Docker stack** — `docker compose up --build`
- 🌱 **Auto-seeded demo accounts** on first startup

---

## Architecture Summary

```
React Frontend (5173)
       │
   FastAPI (8000)
       │
   Coordinator
       │
  LangGraph StateGraph
       │
┌──────┼────────────────┐
│      │                │
Ingestion  Twin   Simulation  Explanation
Agent      Agent    Agent      Agent + MCP
       │
  ┌────┴────────┐
  PostgreSQL  Redis
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed ASCII diagrams of every subsystem.

---

## Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Frontend | React + Vite + TypeScript | 18 / 5 |
| Backend | FastAPI + Uvicorn | 0.100+ |
| Agent Orchestration | LangGraph | latest |
| Language | Python | 3.11 |
| Primary DB | PostgreSQL | 16 |
| Cache | Redis | 7 |
| Message Broker | RabbitMQ | 3 |
| ORM | SQLAlchemy | 2.0+ |
| Auth | JWT HS256 + Auth0 RS256 | — |
| Containers | Docker + Compose | latest |

---

## Prerequisites

**For Docker (recommended):**
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) ≥ 4.x

**For local development (no Docker):**
- Python 3.11+
- Node.js 20+
- PostgreSQL 16 **(optional — SQLite fallback works automatically)**
- Redis 7 **(optional — degraded gracefully)**

---

## Quick Start

### Option A — Docker (recommended)

```bash
# 1. Clone the repo
git clone <repo-url>
cd "Capstone Project"

# 2. Copy env file (optional – defaults work out of the box)
cp .env.example .env

# 3. Launch all services
docker compose up --build
```

Open your browser:
- **App:** http://localhost:5173
- **API docs:** http://localhost:8000/docs
- **RabbitMQ UI:** http://localhost:15672 (guest/guest)

---

### Option B — Local Development

**Backend:**
```bash
cd backend
..\.venv\Scripts\activate         # Windows
pip install -r requirements.txt

uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

---

## Environment Variables

See [`.env.example`](./.env.example) for full reference.

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | SQLite fallback |
| `REDIS_URL` | Redis connection URL | `redis://localhost:6379/0` |
| `JWT_SECRET` | HS256 signing key | demo key |
| `AUTH_DOMAIN` | Auth0 domain (leave empty for demo) | — |
| `VITE_API_BASE_URL` | Backend base URL for frontend | `http://localhost:8000` |

---

## Demo Accounts

Auto-seeded on every startup:

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Doctor | `doctor` | `doctor123` |
| Patient 1 | `patient1` | `patient123` |
| Patient 2 | `patient2` | `patient123` |

Or click the **Demo Login** buttons on the login screen.

---

## API Documentation

Interactive Swagger UI available at **http://localhost:8000/docs** when the backend is running.

### Key Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Liveness probe |
| `GET` | `/ready` | Readiness (DB + Redis + RabbitMQ) |
| `POST` | `/auth/demo-login` | One-click demo login |
| `POST` | `/auth/login` | Standard login → JWT |
| `GET` | `/state?patient_id=` | Current twin state |
| `POST` | `/events` | Submit glucose event |
| `POST` | `/simulate` | Run insulin simulation |
| `GET` | `/logs?patient_id=` | Agent activity timeline |

---

## Demo Workflow

1. Open http://localhost:5173
2. Click **"Login as Patient 1"**
3. View the Patient Dashboard — current glucose, risk state, trend
4. Submit a glucose event (e.g., glucose=180, insulin=4, carbs=60)
5. Watch the twin state update and the agent activity feed log each step
6. Open the Simulation panel — set insulin_adjustment=2.0 → **Run Simulation**
7. View the predicted glucose and natural language explanation

Switch to **Doctor** to see the patient assignment list and review any patient.  
Switch to **Admin** to see the system health dashboard (DB, Redis, RabbitMQ status).

---

## Project Structure

```
/
├── backend/              # FastAPI multi-agent API server
│   ├── app/
│   │   ├── agents/       # Ingestion, Twin, Simulation, Explanation agents
│   │   ├── coordinator/  # LangGraph orchestration
│   │   ├── services/     # MemoryService
│   │   ├── security/     # Auth + RBAC
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Pydantic schemas
│   │   ├── mcp/          # MCP client + in-process analytics server
│   │   ├── a2a/          # A2A broker abstractions
│   │   └── main.py       # App factory + all routes
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/             # React + Vite dashboard
│   ├── src/
│   │   ├── components/   # UI components
│   │   ├── hooks/        # useMedicalApi
│   │   ├── services/     # api.ts HTTP client
│   │   └── App.tsx       # Root + role routing
│   └── Dockerfile
├── specs/                # Original architecture + agent spec docs
├── docker-compose.yml
├── .env.example
├── ARCHITECTURE.md       # Detailed system diagrams
├── IMPLEMENTATION_CONTEXT.md  # AI agent persistent memory
├── START_HERE.md         # Beginner setup guide
└── README.md
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Docker not installed | Follow [START_HERE.md](./START_HERE.md) for local setup |
| PostgreSQL auth fails | Backend auto-falls back to SQLite — check logs for confirmation |
| CORS error in browser | Ensure backend is running on port 8000 |
| Frontend blank page | Check `VITE_API_BASE_URL` is set correctly in `.env` |
| RabbitMQ shows offline | Normal for local dev — A2A not yet wired to agents |
| Port already in use | Change port in `docker-compose.yml` or stop conflicting services |

---

## Future Improvements

- [ ] Real LLM integration (Gemini/GPT) for ExplanationAgent
- [ ] Alembic migrations (replace `create_all`)
- [ ] Bcrypt password hashing
- [ ] Auth0 production configuration
- [ ] Live A2A agent messaging via RabbitMQ
- [ ] Unit + integration test suite
- [ ] CI/CD pipeline
- [ ] Kubernetes deployment manifests

---

## License

This project is a Kaggle × Google Agentic AI educational capstone. Not for clinical use.
