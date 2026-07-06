"""Shared LangGraph workflow state for medical digital twin coordination."""

from enum import Enum
from typing_extensions import NotRequired, TypedDict
from uuid import UUID

from app.agents.ingestion_agent import NormalizedEvent
from app.schemas.event import EventRequest
from app.schemas.simulation import SimulationResponse
from app.schemas.twin import TwinStateResponse


class WorkflowType(str, Enum):
    """Supported LangGraph workflow execution types."""

    EVENT = "event"
    SIMULATION = "simulation"


class GraphState(TypedDict):
    """State shared across LangGraph workflow nodes during coordination."""

    workflow_type: WorkflowType
    patient_id: UUID | None
    event: NotRequired[EventRequest | NormalizedEvent]
    twin_state: NotRequired[TwinStateResponse]
    insulin_adjustment: NotRequired[float]
    simulation_result: NotRequired[SimulationResponse]
    explanation: NotRequired[str]
