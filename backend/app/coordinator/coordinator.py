"""Coordinator skeleton for the medical digital twin multi-agent system."""

from typing import Any
from typing_extensions import TypedDict
from uuid import UUID

from app.agents.twin_agent import TwinAgent
from app.coordinator.graph_runtime import GraphRuntime
from app.coordinator.graph_state import WorkflowType
from app.schemas.simulation import SimulationResponse
from app.schemas.twin import TwinStateResponse


class InterventionResult(TypedDict):
    """Combined simulation and explanation result."""

    simulation: SimulationResponse
    explanation: str


class Coordinator:
    """Thin facade for executing medical digital twin graph workflows."""

    def __init__(
        self,
        graph_runtime: GraphRuntime,
        twin_agent: TwinAgent,
    ) -> None:
        """Initialize the coordinator with graph runtime dependencies."""
        self._graph_runtime = graph_runtime
        self._twin_agent = twin_agent

    @property
    def twin_agent(self) -> TwinAgent:
        """Return the twin agent dependency."""
        return self._twin_agent

    def process_event(self, event: Any) -> TwinStateResponse:
        """Process an event workflow and return the updated twin state."""
        result = self._graph_runtime.invoke(
            {
                "workflow_type": WorkflowType.EVENT,
                "patient_id": event.patient_id,
                "event": event,
            }
        )
        return result["twin_state"]

    def simulate_intervention(
        self,
        patient_id: UUID,
        insulin_adjustment: float,
    ) -> InterventionResult:
        """Run a simulation workflow and return result with explanation."""
        result = self._graph_runtime.invoke(
            {
                "workflow_type": WorkflowType.SIMULATION,
                "patient_id": patient_id,
                "insulin_adjustment": insulin_adjustment,
            }
        )

        return {
            "simulation": result["simulation_result"],
            "explanation": result["explanation"],
        }

    def get_twin_state(self, patient_id: UUID) -> TwinStateResponse:
        """Return a patient's current twin state."""
        return self._graph_runtime.get_twin_state(patient_id)
