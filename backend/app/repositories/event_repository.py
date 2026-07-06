"""Repository for event persistence operations."""

from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.event import Event


class EventRepository:
    """Encapsulates SQLAlchemy access for events."""

    def __init__(self, session: Session) -> None:
        """Initialize the repository with a SQLAlchemy session."""
        self._session = session

    def add(
        self,
        *,
        patient_id: UUID,
        glucose: float,
        insulin: float,
        carbs: float,
        event_timestamp: datetime,
    ) -> Event:
        """Persist a patient event."""
        event = Event(
            id=uuid4(),
            patient_id=patient_id,
            glucose=glucose,
            insulin=insulin,
            carbs=carbs,
            event_timestamp=event_timestamp,
        )
        self._session.add(event)
        self._session.flush()
        return event

    def get_recent_by_patient_id(
        self,
        patient_id: UUID,
        *,
        limit: int,
    ) -> list[Event]:
        """Return recent events for a patient, newest first."""
        statement = (
            select(Event)
            .where(Event.patient_id == patient_id)
            .order_by(Event.event_timestamp.desc(), Event.created_at.desc())
            .limit(limit)
        )
        return list(self._session.scalars(statement))
