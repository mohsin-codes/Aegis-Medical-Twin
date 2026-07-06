# Architecture Pattern

System follows a Coordinator-based Multi-Agent Architecture.

A central coordinator orchestrates workflow between specialized agents.

Architecture style:
- Physical architecture: Modular Monolith
- Logical architecture: Multi-Agent System


**Frontend Dashboard**

Displays:
- current glucose
- predictions
- simulation results
- agent activity logs

**API Gateway / Backend**

Responsibilities:
- expose REST APIs
- authenticate users
- route requests to orchestrator

- Endpoints:
    - POST /events 
    - GET /state
    - POST /simulate

**Coordinator Agent**

Responsibilities:
- workflow orchestration
- task delegation
- state transition routing

**Ingestion Agent**

Responsibilities:
- validate incoming data
- normalize events
- reject invalid payloads
- input example:
    {
        "glucose": 180,
        "insulin": 4,
        "carbs": 60,
        "timestamp": "2026-06-20T08:00:00Z"
    }
- Example invalid:
    - glucose < 0
    - carbs < 0

**Twin Agent**

Responsibilities:
- maintain patient twin state
- update physiological variables
- State includes:
    - glucose
    - insulin sensitivity
    - risk state

**Simulation Agent**

Responsibilities:
- run intervention simulations
- Example:
    - What happens if insulin +2 units?
- Outputs  : future glucose trajectory.

**Explanation Agent**

Responsibilities:
- convert model output to natural language
- explain risk and simulation outcomes

**Storage Layer**

- Postgres:
    - patient profile
    - historical events
    - simulation history

- Redis:
    - working memory
    - active twin state cache

- Redis is cache only
- Postgres remains source of truth.

**Communication Protocols**
- Agent communication: internal coodinator routing
- External communication: REST API
-Current agent communication:
    - in-process coordinator routing

- Future protocols:
    - A2A for inter-agent communication
    - MCP for external tools


**Failure Handling**
- invalid event: reject request
- agent failure: coordinator returns error
- DB failure: fail safely

**Data Flow**
1. User submits glucose event
2. API receives request
3. Coordinator routes to Ingestion Agent
4. Ingestion Agent validates event
5. Twin Agent updates patient state
6. Simulation Agent runs prediction if requested
7. Explanation Agent generates summary
8. Response returned to UI
