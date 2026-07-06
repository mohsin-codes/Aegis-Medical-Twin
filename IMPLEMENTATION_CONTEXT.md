# Aegis Medical Digital Twin — Implementation Context

> **Purpose:** Persistent project memory for AI agents. Read this file first.
> Last updated: 2026-07-05

---

## 1. Project Overview

**Aegis** is a multi-agent AI system that predicts short-term glucose changes and simulates insulin interventions for diabetes patients. It is a Kaggle × Google Agentic AI capstone project demonstrating A2A, MCP, and LangGraph agent orchestration patterns.

**Core value proposition:**
- Ingest physiological glucose events
- Maintain a stateful "Digital Twin" per patient
- Simulate "what-if" insulin adjustment scenarios
- Explain outcomes in natural language

> ⚠️ This system does **not** diagnose disease or autonomously administer insulin. All output is advisory.

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + TypeScript + TailwindCSS |
| Backend | FastAPI (Python 3.11) + Uvicorn |
| Orchestration | LangGraph (StateGraph) |
| Agent Protocol | A2A (planned), MCP (in-process) |
| Primary DB | PostgreSQL 16 via SQLAlchemy 2 + psycopg3 |
| Cache | Redis 7 |
| Message Broker | RabbitMQ 3 (broker abstraction, not yet wired) |
| Auth | Local HS256 JWT (demo) + Auth0 JWKS (production) |
| Containerization | Docker + Docker Compose |

---

## 3. Architecture Pattern

- **Physical:** Modular Monolith
- **Logical:** Multi-Agent System with central Coordinator
- **Coordinator pattern:** Coordinator builds and routes LangGraph workflows
- **Storage pattern:** Redis-first read, PostgreSQL write-through

---

## 4. Folder Structure

```
/
├── backend/
│   └── app/
│       ├── agents/          # Ingestion, Twin, Simulation, Explanation agents
│       ├── a2a/             # A2A broker/publisher/subscriber abstractions
│       ├── api/             # (reserved for future router modules)
│       ├── cache/           # Redis client + cache key helpers
│       ├── coordinator/     # Coordinator facade + LangGraph runtime + GraphState
│       ├── mcp/             # MCP client + in-process analytics server
│       ├── models/          # SQLAlchemy ORM models
│       ├── repositories/    # Data access layer per model
│       ├── schemas/         # Pydantic request/response contracts
│       ├── security/        # JWT auth + RBAC authorization
│       ├── services/        # MemoryService (orchestrates DB + cache)
│       ├── storage/         # DB engine, session factory, seed script
│       └── main.py          # FastAPI app factory + all route definitions
├── frontend/
│   └── src/
│       ├── components/      # UI components (ActivityFeed, Charts, Panels, etc.)
│       ├── hooks/           # useMedicalApi — main data fetching hook
│       ├── services/        # api.ts — typed HTTP client
│       ├── App.tsx          # Root: login gate + role routing
│       └── types.ts         # Shared TypeScript interfaces
├── specs/                   # Original product/architecture/eval specs
├── docker-compose.yml
├── .env.example
├── README.md
├── ARCHITECTURE.md
└── START_HERE.md
```

---

## 5. Completed Milestones

- [x] Core multi-agent LangGraph workflow (event + simulation paths)
- [x] FastAPI REST API (`/health`, `/ready`, `/state`, `/events`, `/simulate`, `/logs`)
- [x] Auth endpoints (`/auth/login`, `/auth/register`, `/auth/demo-login`)
- [x] Doctor management (`/doctor/assign`)
- [x] PostgreSQL persistence (patients, events, simulations, twin states, users, agent logs)
- [x] Redis cache layer (twin state + recent events, TTL-based)
- [x] Role-based access control (PATIENT, DOCTOR, ADMIN, AGENT)
- [x] Dual-protocol JWT: local HS256 demo mode + Auth0 production fallback
- [x] Real agent activity feed (DB-backed, replaces client-side mocks)
- [x] Role-gated frontend views (Login → Patient/Doctor/Admin dashboards)
- [x] Auto-seeded demo accounts on startup
- [x] SQLite auto-fallback when PostgreSQL is unreachable
- [x] Docker Compose full-stack containerization

---

## 6. Pending / Roadmap

- [ ] Real LLM integration for ExplanationAgent (currently rule-based)
- [ ] RabbitMQ A2A message routing (broker abstraction exists, not wired to agents)
- [ ] Alembic database migrations (currently uses `metadata.create_all`)
- [ ] Refresh token rotation
- [ ] Patient registration self-service flow
- [ ] Multi-language explanation support
- [ ] Production Auth0 configuration + JWKS endpoint
- [ ] Test suite (unit + integration)
- [ ] CI/CD pipeline

---

## 7. API Routes

### Public / Auth
| Method | Path | Description |
|---|---|---|
| GET | `/health` | Liveness check → `{"status":"healthy"}` |
| GET | `/ready` | Readiness check → DB + Redis + RabbitMQ status |
| POST | `/auth/register` | Register new user (username, password, role) |
| POST | `/auth/login` | Authenticate → JWT token |
| POST | `/auth/demo-login` | One-click demo login by username or role |

### Protected (Bearer token required)
| Method | Path | Auth Roles | Description |
|---|---|---|---|
| GET | `/state?patient_id=` | ALL | Get current twin state |
| POST | `/events` | PATIENT, DOCTOR, ADMIN | Submit physiological event |
| POST | `/simulate` | PATIENT, DOCTOR, ADMIN | Run insulin intervention simulation |
| GET | `/logs?patient_id=` | ALL | Get last 20 agent activity logs |
| POST | `/doctor/assign` | ADMIN, DOCTOR | Assign patient to doctor |

---

## 8. Data Flow

```
User submits glucose event
  → POST /events (Bearer JWT)
  → authorize_event_write() — RBAC check
  → Coordinator.process_event()
  → LangGraph: router → ingestion_node → twin_node → END
      ingestion_node: normalize + validate + log
      twin_node: compute state + persist DB + cache Redis + log
  → return TwinStateResponse

User runs simulation
  → POST /simulate (Bearer JWT)
  → authorize_simulation_run() — RBAC check
  → Coordinator.simulate_intervention()
  → LangGraph: router → simulation_node → explanation_node → END
      simulation_node: compute predicted glucose + persist + log
      explanation_node: MCP analytics → generate text explanation + log
  → return InterventionResult {simulation, explanation}
```

---

## 9. Database Models

| Table | Key Fields |
|---|---|
| `patients` | id (UUID PK), created_at |
| `users` | id, username, password_hash, role, patient_id (FK opt) |
| `doctor_patient_assignments` | id, doctor_id (FK→users), patient_id (FK→patients) |
| `events` | id, patient_id, glucose, insulin, carbs, event_timestamp |
| `twin_states` | patient_id (PK), glucose, insulin_sensitivity, risk_state, updated_at |
| `simulations` | id, patient_id, insulin_adjustment, predicted_glucose, risk_change |
| `agent_logs` | id, patient_id, agent, event, state, timestamp |

---

## 10. Security Model

- **Authentication:** JWT Bearer tokens. Demo mode: HS256 local secret. Production: Auth0 RS256 JWKS.
- **Authorization:** `AuthenticatedPrincipal` extracted from token. Policy checks in `AuthorizationPolicy`.
  - PATIENT: own patient_id only
  - DOCTOR: assigned_patient_ids from JWT
  - ADMIN: all patients
  - AGENT: permission-string scoped
- **Password hashing:** SHA-256 (demo only — upgrade to bcrypt in production)

---

## 11. MCP Design

- **Transport:** In-process (no network hop)
- **Server:** `analytics` server with 3 tools:
  - `calculate_glucose_trend` — trend direction from event history
  - `detect_anomaly` — spike detection (>40 mg/dL delta)
  - `summarize_recent_events` — summary string
- **Client:** `MCPClient` wraps `MCPTransport` protocol
- **Used by:** ExplanationAgent during simulation workflow

---

## 12. A2A Design

- **Status:** Abstraction layer complete, not wired to live agents
- **Components:** `Broker` protocol, `A2APublisher`, `A2ASubscriber`, `A2AMessage`
- **Intended use:** Inter-agent async messaging via RabbitMQ exchange
- **Exchange:** `medical_digital_twin.a2a`

---

## 13. Seed Data (auto-created on startup)

| Role | Username | Password | Patient ID |
|---|---|---|---|
| admin | admin | admin123 | — |
| doctor | doctor | doctor123 | — (assigned to both) |
| patient | patient1 | patient123 | 00000000-0000-0000-0000-000000000001 |
| patient | patient2 | patient123 | 00000000-0000-0000-0000-000000000002 |

---

## 14. Known Limitations

1. **SHA-256 passwords** — suitable for demo, must switch to bcrypt/argon2 for production
2. **No Alembic migrations** — schema managed via `metadata.create_all`; destructive on schema changes
3. **SQLite fallback** — for local dev without PostgreSQL; not suitable for multi-worker production
4. **RabbitMQ not wired** — A2A broker abstraction exists but no live agent uses it yet
5. **No LLM** — ExplanationAgent generates rule-based text only
6. **Single Uvicorn worker** — horizontally scalable but needs Redis session sharing

---

## 15. Deployment Architecture

```
                  ┌─────────────────────────────┐
                  │        Docker Network         │
                  │                               │
  Browser ──────▶│ :5173 frontend (Vite/React)   │
                  │           │                   │
                  │           ▼                   │
                  │ :8000 backend (FastAPI)        │
                  │      │         │              │
                  │      ▼         ▼              │
                  │  :5432 db   :6379 redis       │
                  │  (postgres) (cache)           │
                  │      │                        │
                  │  :5672 rabbitmq (broker)      │
                  │  :15672 management UI         │
                  └─────────────────────────────┘
```

---

## 16. Environment Variables (key ones)

| Variable | Used By | Default |
|---|---|---|
| `DATABASE_URL` | backend | sqlite fallback |
| `REDIS_URL` | backend | localhost:6379 |
| `RABBITMQ_HOST` | backend health check | localhost |
| `JWT_SECRET` | backend auth | demo-secret-key-12345 |
| `AUTH_DOMAIN` | backend auth0 | (empty = skip) |
| `VITE_API_BASE_URL` | frontend | http://localhost:8000 |
