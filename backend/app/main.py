"""ASGI application entry point."""

from contextlib import asynccontextmanager
import os
import socket
from typing import Annotated
from uuid import UUID

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from redis import Redis
from sqlalchemy.orm import Session

from app.agents.explanation_agent import ExplanationAgent
from app.agents.ingestion_agent import IngestionAgent
from app.agents.simulation_agent import SimulationAgent
from app.agents.twin_agent import TwinAgent
from app.cache.redis_client import get_redis_client
from app.coordinator.coordinator import Coordinator, InterventionResult
from app.coordinator.graph_runtime import GraphRuntime
from app.mcp.client import InProcessMCPTransport, MCPClient
from app.schemas.event import EventRequest
from app.schemas.simulation import SimulationRequest
from app.schemas.twin import TwinStateResponse
from app.security.authorization import (
    authorize_event_write,
    authorize_patient_access,
    authorize_simulation_run,
)
from app.services.memory_service import MemoryService
from app.storage.database import get_db_session


class RegisterRequest(BaseModel):
    username: str = Field(min_length=1)
    password: str = Field(min_length=1)
    role: str = Field(pattern="^(patient|doctor|admin)$")


class LoginRequest(BaseModel):
    username: str
    password: str


class DemoLoginRequest(BaseModel):
    username: str | None = None
    role: str | None = None


class AssignmentRequest(BaseModel):
    doctor_id: UUID
    patient_id: UUID


def check_rabbitmq() -> bool:
    """Validate RabbitMQ by checking socket connection on exposed port."""
    host = os.getenv("RABBITMQ_HOST", "localhost")
    port = int(os.getenv("RABBITMQ_PORT", "5672"))
    try:
        with socket.create_connection((host, port), timeout=1.0):
            return True
    except Exception:
        return False


@asynccontextmanager
async def lifespan(app: FastAPI):
    """DB setup and seed execution on FastAPI startup."""
    from app.models.base import Base
    from app.storage.database import engine

    # Import all models to ensure they are registered on Base
    import app.models.patient
    import app.models.event
    import app.models.simulation
    import app.models.twin_state
    import app.models.user
    import app.models.agent_log

    Base.metadata.create_all(bind=engine)

    # Seed data
    from app.storage.seed import seed_data
    from app.storage.database import SessionLocal
    db = SessionLocal()
    try:
        seed_data(db)
    finally:
        db.close()

    yield


def build_coordinator(
    session: Session,
    redis_client: Redis,
) -> Coordinator:
    """Build the coordinator and its agent dependencies."""
    ingestion_agent = IngestionAgent()
    twin_agent = TwinAgent()
    simulation_agent = SimulationAgent()
    memory_service = MemoryService(session=session, redis_client=redis_client)
    mcp_client = MCPClient(transport=InProcessMCPTransport())
    explanation_agent = ExplanationAgent(
        mcp_client=mcp_client,
        memory_service=memory_service,
    )
    graph_runtime = GraphRuntime(
        ingestion_agent=ingestion_agent,
        twin_agent=twin_agent,
        simulation_agent=simulation_agent,
        explanation_agent=explanation_agent,
        memory_service=memory_service,
    )

    return Coordinator(
        graph_runtime=graph_runtime,
        twin_agent=twin_agent,
    )


def get_coordinator(
    session: Annotated[Session, Depends(get_db_session)],
) -> Coordinator:
    """Build a request-scoped coordinator."""
    return build_coordinator(
        session=session,
        redis_client=get_redis_client(),
    )


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    app = FastAPI(title="Medical Digital Twin API", version="0.1.0", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:5173",
            "http://localhost:5174",
            "http://127.0.0.1:5173",
            "http://127.0.0.1:5174",
        ],
        allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/health")
    async def health_check() -> dict[str, str]:
        """Return the service health status."""
        return {"status": "healthy"}

    @app.get("/ready")
    async def readiness_check(
        db: Annotated[Session, Depends(get_db_session)],
    ) -> JSONResponse:
        """Check availability of Postgres DB, Redis and RabbitMQ."""
        from sqlalchemy import text
        
        # 1. DB check
        db_ok = False
        try:
            db.execute(text("SELECT 1"))
            db_ok = True
        except Exception:
            pass

        # 2. Redis check
        redis_ok = False
        try:
            r = get_redis_client()
            r.ping()
            redis_ok = True
        except Exception:
            pass

        # 3. RabbitMQ check
        rabbitmq_ok = check_rabbitmq()

        healthy = db_ok and redis_ok and rabbitmq_ok
        status_code = status.HTTP_200_OK if healthy else status.HTTP_503_SERVICE_UNAVAILABLE

        return JSONResponse(
            status_code=status_code,
            content={
                "status": "ready" if healthy else "unready",
                "components": {
                    "database": "healthy" if db_ok else "unhealthy",
                    "redis": "healthy" if redis_ok else "unhealthy",
                    "rabbitmq": "healthy" if rabbitmq_ok else "unhealthy"
                }
            }
        )

    @app.post("/auth/register")
    async def register(
        request: RegisterRequest,
        db: Annotated[Session, Depends(get_db_session)],
    ):
        """Register a new user account."""
        from app.models.user import User
        from app.models.patient import Patient
        from app.storage.seed import hash_password

        existing = db.query(User).filter_by(username=request.username).first()
        if existing:
            raise HTTPException(status_code=400, detail="Username already registered")

        patient_id = None
        if request.role == "patient":
            new_patient = Patient()
            db.add(new_patient)
            db.flush()
            patient_id = new_patient.id

        new_user = User(
            username=request.username,
            password_hash=hash_password(request.password),
            role=request.role,
            patient_id=patient_id,
        )
        db.add(new_user)
        db.commit()

        return {
            "status": "success",
            "message": "User registered successfully",
            "user_id": str(new_user.id),
            "patient_id": str(patient_id) if patient_id else None,
        }

    @app.post("/auth/login")
    async def login(
        request: LoginRequest,
        db: Annotated[Session, Depends(get_db_session)],
    ):
        """Authenticate user and return access token."""
        from app.models.user import User, DoctorPatientAssignment
        from app.storage.seed import hash_password
        from app.security.auth import generate_access_token

        user = db.query(User).filter_by(username=request.username).first()
        if not user or user.password_hash != hash_password(request.password):
            raise HTTPException(status_code=401, detail="Invalid username or password")

        assigned_ids = []
        if user.role == "doctor":
            assignments = db.query(DoctorPatientAssignment).filter_by(doctor_id=user.id).all()
            assigned_ids = [a.patient_id for a in assignments]

        token = generate_access_token(
            user_id=str(user.id),
            role=user.role,
            patient_id=user.patient_id,
            assigned_patient_ids=assigned_ids,
        )

        return {
            "access_token": token,
            "token_type": "bearer",
            "role": user.role,
            "username": user.username,
            "patient_id": str(user.patient_id) if user.patient_id else None,
            "assigned_patient_ids": [str(pid) for pid in assigned_ids],
        }

    @app.post("/auth/demo-login")
    async def demo_login(
        request: DemoLoginRequest,
        db: Annotated[Session, Depends(get_db_session)],
    ):
        """Fast authentications for demonstration roles."""
        from app.models.user import User, DoctorPatientAssignment
        from app.security.auth import generate_access_token

        user = None
        if request.username:
            user = db.query(User).filter_by(username=request.username).first()
        elif request.role:
            user = db.query(User).filter_by(role=request.role.lower()).first()

        if not user:
            raise HTTPException(status_code=404, detail="Demo user not found")

        assigned_ids = []
        if user.role == "doctor":
            assignments = db.query(DoctorPatientAssignment).filter_by(doctor_id=user.id).all()
            assigned_ids = [a.patient_id for a in assignments]

        token = generate_access_token(
            user_id=str(user.id),
            role=user.role,
            patient_id=user.patient_id,
            assigned_patient_ids=assigned_ids,
        )

        return {
            "access_token": token,
            "token_type": "bearer",
            "role": user.role,
            "username": user.username,
            "patient_id": str(user.patient_id) if user.patient_id else None,
            "assigned_patient_ids": [str(pid) for pid in assigned_ids],
        }

    @app.post("/doctor/assign")
    async def assign_patient(
        request: AssignmentRequest,
        db: Annotated[Session, Depends(get_db_session)],
    ):
        """Assign a patient's digital twin to a clinician."""
        from app.models.user import User, DoctorPatientAssignment

        doc = db.query(User).filter_by(id=request.doctor_id, role="doctor").first()
        if not doc:
            raise HTTPException(status_code=404, detail="Doctor not found")

        existing = db.query(DoctorPatientAssignment).filter_by(
            doctor_id=request.doctor_id,
            patient_id=request.patient_id
        ).first()
        if existing:
            return {"status": "success", "message": "Patient already assigned to doctor"}

        assignment = DoctorPatientAssignment(
            doctor_id=request.doctor_id,
            patient_id=request.patient_id
        )
        db.add(assignment)
        db.commit()

        return {"status": "success", "message": "Patient assigned to doctor successfully"}

    @app.get("/logs")
    async def get_logs(
        patient_id: Annotated[UUID, Depends(authorize_patient_access)],
        db: Annotated[Session, Depends(get_db_session)],
    ):
        """Return chronological agent logs for a patient."""
        from app.models.agent_log import AgentLog
        logs = db.query(AgentLog).filter_by(patient_id=patient_id).order_by(AgentLog.timestamp.desc()).limit(20).all()
        return [
            {
                "agent": log.agent,
                "event": log.event,
                "state": log.state,
                "time": log.timestamp.strftime("%H:%M:%S")
            }
            for log in reversed(logs)
        ]

    @app.post("/events", response_model=TwinStateResponse)
    async def process_event(
        event: Annotated[EventRequest, Depends(authorize_event_write)],
        coordinator: Annotated[Coordinator, Depends(get_coordinator)],
    ) -> TwinStateResponse:
        """Process an event and return the updated twin state."""
        return coordinator.process_event(event)

    @app.get("/state", response_model=TwinStateResponse)
    async def get_state(
        patient_id: Annotated[UUID, Depends(authorize_patient_access)],
        coordinator: Annotated[Coordinator, Depends(get_coordinator)],
    ) -> TwinStateResponse:
        """Return the current digital twin state."""
        return coordinator.get_twin_state(patient_id)

    @app.post("/simulate")
    async def simulate_intervention(
        request: Annotated[SimulationRequest, Depends(authorize_simulation_run)],
        coordinator: Annotated[Coordinator, Depends(get_coordinator)],
    ) -> InterventionResult:
        """Simulate an insulin intervention and return the result."""
        return coordinator.simulate_intervention(
            patient_id=request.patient_id,
            insulin_adjustment=request.insulin_adjustment,
        )

    return app


app = create_app()
