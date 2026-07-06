"""Agent skeleton for ingesting medical digital twin events."""

from datetime import datetime
from typing_extensions import TypedDict
from uuid import UUID

from app.schemas.event import EventRequest


class NormalizedEvent(TypedDict):
    """Normalized event payload produced by the ingestion agent."""

    patient_id: UUID
    glucose: float
    insulin: float
    carbs: float
    timestamp: datetime


class IngestionAgent:
    """Coordinates validation and normalization of incoming event payloads."""

    def process_event(self, event: EventRequest) -> NormalizedEvent:
        """Normalize a validated incoming event payload."""
        return {
            "patient_id": event.patient_id,
            "glucose": round(event.glucose, 2),
            "insulin": round(event.insulin, 2),
            "carbs": round(event.carbs, 2),
            "timestamp": event.timestamp,
        }
