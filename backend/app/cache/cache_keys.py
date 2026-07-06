"""Centralized Redis cache key builders."""

from uuid import UUID


def twin_state_key(patient_id: UUID | str) -> str:
    """Return the Redis key for a patient's digital twin state."""
    return f"patient:{patient_id}:twin_state"


def recent_events_key(patient_id: UUID | str) -> str:
    """Return the Redis key for a patient's recent events."""
    return f"patient:{patient_id}:recent_events"
