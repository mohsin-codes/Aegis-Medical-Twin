"""Repository for simulation persistence operations."""

from uuid import UUID, uuid4

from sqlalchemy.orm import Session

from app.models.simulation import Simulation
from app.schemas.simulation import SimulationResponse


class SimulationRepository:
    """Encapsulates SQLAlchemy access for simulations."""

    def __init__(self, session: Session) -> None:
        """Initialize the repository with a SQLAlchemy session."""
        self._session = session

    def add(
        self,
        *,
        patient_id: UUID,
        insulin_adjustment: float,
        simulation_result: SimulationResponse,
    ) -> Simulation:
        """Persist an intervention simulation result."""
        simulation = Simulation(
            id=uuid4(),
            patient_id=patient_id,
            insulin_adjustment=insulin_adjustment,
            predicted_glucose=simulation_result.predicted_glucose,
            risk_change=simulation_result.risk_change.value,
        )
        self._session.add(simulation)
        self._session.flush()
        return simulation
