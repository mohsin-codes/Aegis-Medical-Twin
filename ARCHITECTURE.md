# Aegis Medical Digital Twin — Architecture

> Component diagrams, data flows, and design decisions.

---

## 1. System Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                        AEGIS SYSTEM                              │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │               React + Vite Frontend (port 5173)          │   │
│  │  ┌─────────┐ ┌──────────┐ ┌────────────┐ ┌──────────┐  │   │
│  │  │  Login  │ │ Patient  │ │   Doctor   │ │  Admin   │  │   │
│  │  │  Screen │ │Dashboard │ │   Portal   │ │ Console  │  │   │
│  │  └────┬────┘ └────┬─────┘ └─────┬──────┘ └────┬─────┘  │   │
│  │       └───────────┴─────────────┴──────────────┘        │   │
│  │                       api.ts (HTTP Client)               │   │
│  └────────────────────────────┬─────────────────────────────┘   │
│                               │ HTTP REST (Bearer JWT)           │
│  ┌────────────────────────────▼─────────────────────────────┐   │
│  │               FastAPI Backend (port 8000)                 │   │
│  │  Auth Middleware → RBAC Authorization → Route Handlers   │   │
│  │                                                           │   │
│  │  /health  /ready  /auth/*  /state  /events               │   │
│  │  /simulate  /logs  /doctor/assign                        │   │
│  └────────────────────────────┬─────────────────────────────┘   │
│                               │                                  │
│  ┌────────────────────────────▼─────────────────────────────┐   │
│  │                     Coordinator                           │   │
│  │         (thin facade over LangGraph runtime)             │   │
│  └────────────────────────────┬─────────────────────────────┘   │
│                               │                                  │
│  ┌────────────────────────────▼─────────────────────────────┐   │
│  │                  LangGraph StateGraph                     │   │
│  │                                                           │   │
│  │   START → router → [event_path │ simulation_path] → END  │   │
│  │                                                           │   │
│  │   event_path:      ingestion_node → twin_node            │   │
│  │   simulation_path: simulation_node → explanation_node    │   │
│  └──────┬──────────┬──────────────┬────────────────┬────────┘   │
│         │          │              │                │             │
│  ┌──────▼──┐ ┌─────▼────┐ ┌──────▼──────┐ ┌──────▼──────┐    │
│  │Ingestion│ │  Twin    │ │ Simulation  │ │ Explanation │    │
│  │ Agent   │ │  Agent   │ │   Agent     │ │   Agent     │    │
│  └─────────┘ └──────────┘ └─────────────┘ └──────┬──────┘    │
│                                                   │ MCP       │
│                                           ┌───────▼────────┐  │
│                                           │ MCP Analytics  │  │
│                                           │ (in-process)   │  │
│                                           └────────────────┘  │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                    Memory Layer                            │  │
│  │   MemoryService coordinates:                              │  │
│  │   ┌─────────────────┐    ┌──────────────────────────┐   │  │
│  │   │  PostgreSQL 16  │    │       Redis 7            │   │  │
│  │   │  (source truth) │    │   (twin state cache +    │   │  │
│  │   │  patients       │◄──▶│    recent events cache)  │   │  │
│  │   │  events         │    └──────────────────────────┘   │  │
│  │   │  simulations    │                                    │  │
│  │   │  twin_states    │    ┌──────────────────────────┐   │  │
│  │   │  users          │    │    RabbitMQ (A2A)        │   │  │
│  │   │  agent_logs     │    │  (broker abstraction —   │   │  │
│  │   └─────────────────┘    │   not wired to agents)   │   │  │
│  │                          └──────────────────────────┘   │  │
│  └───────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

---

## 2. Backend Architecture

```
app/
├── main.py                   ← FastAPI app factory
│   └── create_app()
│       ├── lifespan()        ← DB create + seed on startup
│       ├── CORSMiddleware
│       └── Routes (inline)
│
├── security/
│   ├── auth.py               ← JWT decode + generate (HS256 + Auth0)
│   ├── authorization.py      ← AuthorizationPolicy (RBAC logic)
│   ├── dependencies.py       ← FastAPI dependency guards
│   ├── principal.py          ← AuthenticatedPrincipal dataclass
│   └── roles.py              ← Role enum (PATIENT/DOCTOR/ADMIN/AGENT)
│
├── coordinator/
│   ├── coordinator.py        ← Public facade (process_event, simulate)
│   ├── graph_runtime.py      ← LangGraph StateGraph + node methods
│   └── graph_state.py        ← GraphState TypedDict + WorkflowType
│
├── agents/
│   ├── ingestion_agent.py    ← Validates + normalizes event payloads
│   ├── twin_agent.py         ← Computes next twin state from event
│   ├── simulation_agent.py   ← Simulates insulin adjustment
│   └── explanation_agent.py  ← MCP-enriched text explanation
│
├── services/
│   └── memory_service.py     ← Redis-first reads, PG writes + agent logging
│
├── repositories/             ← SQLAlchemy data access per model
├── models/                   ← SQLAlchemy ORM models
├── schemas/                  ← Pydantic request/response models
├── cache/                    ← Redis client + cache key helpers
├── mcp/                      ← MCP client + in-process server registry
├── a2a/                      ← A2A broker/pub/sub abstractions
└── storage/
    ├── database.py           ← Engine factory (PG + SQLite fallback)
    └── seed.py               ← Demo data seeding
```

---

## 3. Frontend Architecture

```
src/
├── App.tsx                  ← Root: auth gate + role-based view routing
│   ├── [no user]  → LoginScreen
│   ├── [patient]  → DashboardView (own patient_id)
│   ├── [doctor]   → DoctorPortal → patient select → DashboardView
│   └── [admin]    → AdminConsole (health + assignment)
│
├── hooks/
│   └── useMedicalApi(patientId)
│       ├── checkBackend()   ← GET /health
│       ├── refreshState()   ← GET /state + GET /logs
│       ├── updateTwin()     ← POST /events
│       └── runSimulation()  ← POST /simulate
│
├── services/
│   └── api.ts              ← Typed HTTP client (reads token from localStorage)
│
├── components/
│   ├── ActivityFeed.tsx     ← Real-time agent log timeline
│   ├── DashboardHeader.tsx  ← Backend status indicator
│   ├── DigitalTwinStateCard.tsx
│   ├── KpiGrid.tsx          ← Glucose, risk, trend, active agents
│   ├── PatientEventPanel.tsx ← Event submission form
│   ├── SimulationPanel.tsx  ← Insulin simulation runner
│   ├── TrendChart.tsx       ← Recharts glucose history
│   └── ArchitectureModal.tsx
│
└── types.ts                 ← Shared TypeScript types
```

---

## 4. LangGraph Workflow

```
                    ┌─────────────────────┐
                    │        START         │
                    └──────────┬──────────┘
                               │
                    ┌──────────▼──────────┐
                    │       router        │
                    │  (reads workflow_   │
                    │   type from state)  │
                    └─────┬─────────┬─────┘
                          │         │
               WorkflowType         WorkflowType
               .EVENT               .SIMULATION
                          │         │
              ┌───────────▼─┐   ┌───▼──────────────┐
              │ ingestion_  │   │  simulation_node  │
              │    node     │   │  (SimulAgent)     │
              │(IngestionAg)│   │  predicts glucose │
              │ normalize   │   │  + saves result   │
              │ + log       │   │  + logs           │
              └───────┬─────┘   └────────┬──────────┘
                      │                  │
              ┌───────▼─────┐   ┌────────▼──────────┐
              │  twin_node  │   │ explanation_node   │
              │ (TwinAgent) │   │ (ExplanationAgent) │
              │ update state│   │  MCP analytics     │
              │ + cache     │   │  + text generation │
              │ + log       │   │  + logs            │
              └───────┬─────┘   └────────┬──────────┘
                      │                  │
                    ┌─▼──────────────────▼─┐
                    │          END          │
                    └───────────────────────┘
```

---

## 5. Memory Architecture

```
Request comes in
      │
      ▼
MemoryService.get_twin_state(patient_id)
      │
      ├──▶ Redis GET twin_state:{patient_id}
      │          ├── HIT  → return cached TwinStateResponse
      │          └── MISS ↓
      │
      └──▶ PostgreSQL: TwinStateRepository.get_by_patient_id()
                ├── FOUND → cache in Redis (TTL=300s) → return
                └── NOT FOUND → return default state (glucose=100, low risk)

Write path (after twin update):
MemoryService.save_twin_state()
      ├──▶ PatientRepository.get_or_create(patient_id)
      ├──▶ TwinStateRepository.upsert(patient_id, state)
      ├──▶ session.commit()
      └──▶ Redis SET twin_state:{patient_id} (write-through, TTL=300s)
```

---

## 6. MCP Architecture

```
ExplanationAgent
      │
      ▼
MCPClient.invoke_tool(server_name, tool_name, arguments)
      │
      ▼
InProcessMCPTransport._tools[server_name][tool_name](arguments)
      │
      ├── analytics.calculate_glucose_trend(recent_events)
      ├── analytics.detect_anomaly(recent_events)
      └── analytics.summarize_recent_events(recent_events)
```

Future: Replace `InProcessMCPTransport` with a network-connected transport to external MCP servers.

---

## 7. A2A Architecture (Planned)

```
Agent A                    RabbitMQ                Agent B
   │                          │                       │
   ├─ A2APublisher.publish() ─▶ exchange: a2a         │
   │   (message, routing_key)  │                       │
   │                          ├──▶ queue: a2a.AgentB  │
   │                          │                       │
   │                          └──────────────────────▶│
   │                                        A2ASubscriber.subscribe()
   │                                        handler(A2AMessage)
```

---

## 8. Deployment Architecture

```
docker compose up --build

┌────────────────────────────────────────────────────────┐
│                   aegis_network (bridge)                │
│                                                         │
│  ┌──────────────┐   ┌──────────────┐                  │
│  │  aegis_db    │   │ aegis_cache  │                  │
│  │ postgres:16  │   │  redis:7     │                  │
│  │  port 5432   │   │  port 6379   │                  │
│  └──────┬───────┘   └──────┬───────┘                  │
│         │                  │                           │
│  ┌──────▼──────────────────▼───────────┐              │
│  │           aegis_backend             │              │
│  │         fastapi + uvicorn           │              │
│  │           port 8000                 │◄─────────┐  │
│  └─────────────────────────────────────┘          │  │
│                                                    │  │
│  ┌─────────────────────────────────────┐           │  │
│  │           aegis_frontend            │           │  │
│  │         vite dev server             │           │  │
│  │           port 5173                 │───────────┘  │
│  └─────────────────────────────────────┘              │
│                                                         │
│  ┌──────────────────────────────────┐                  │
│  │           aegis_broker           │                  │
│  │    rabbitmq management           │                  │
│  │    AMQP: 5672  UI: 15672         │                  │
│  └──────────────────────────────────┘                  │
└────────────────────────────────────────────────────────┘

Volumes: postgres_data, redis_data, rabbitmq_data (all persistent)
```
