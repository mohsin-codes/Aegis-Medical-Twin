"""Repository for digital twin state persistence operations."""

from uuid import UUID

from sqlalchemy.orm import Session

from app.models.twin_state import TwinState
from app.schemas.twin import TwinStateResponse


class TwinStateRepository:
    """Encapsulates SQLAlchemy access for twin states."""

    def __init__(self, session: Session) -> None:
        """Initialize the repository with a SQLAlchemy session."""
        self._session = session

    def get_by_patient_id(self, patient_id: UUID) -> TwinState | None:
        """Return the persisted twin state for a patient, if it exists."""
        return self._session.get(TwinState, patient_id)

    def upsert(
        self,
        patient_id: UUID,
        state: TwinStateResponse,
    ) -> TwinState:
        """Create or update a patient's persisted twin state."""
        twin_state = self.get_by_patient_id(patient_id)
        if twin_state is None:
            twin_state = TwinState(patient_id=patient_id)
            self._session.add(twin_state)

        twin_state.glucose = state.glucose
        twin_state.insulin_sensitivity = state.insulin_sensitivity
        twin_state.risk_state = state.risk_state.value
        self._session.flush()
        return twin_state
