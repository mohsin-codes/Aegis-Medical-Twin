"""Persistent memory service backed by PostgreSQL and Redis."""

from __future__ import annotations

from contextlib import suppress
from datetime import datetime
import json
from os import getenv
from typing import Mapping
from uuid import UUID

from redis import Redis
from redis.exceptions import RedisError
from sqlalchemy.orm import Session

from app.agents.ingestion_agent import NormalizedEvent
from app.agents.twin_agent import DEFAULT_GLUCOSE, DEFAULT_INSULIN_SENSITIVITY
from app.cache.cache_keys import recent_events_key, twin_state_key
from app.models.event import Event
from app.repositories.event_repository import EventRepository
from app.repositories.patient_repository import PatientRepository
from app.repositories.simulation_repository import SimulationRepository
from app.repositories.twin_state_repository import TwinStateRepository
from app.schemas.event import EventRequest
from app.schemas.simulation import SimulationResponse
from app.schemas.twin import RiskState, TwinStateResponse


DEFAULT_RECENT_EVENTS_LIMIT = 10
DEFAULT_CACHE_TTL_SECONDS = 300


class MemoryService:
    """Coordinates persistent memory access across PostgreSQL and Redis."""

    def __init__(
        self,
        session: Session,
        redis_client: Redis,
    ) -> None:
        """Initialize memory service dependencies."""
        self._session = session
        self._redis = redis_client
        self._patients = PatientRepository(session)
        self._twin_states = TwinStateRepository(session)
        self._events = EventRepository(session)
        self._simulations = SimulationRepository(session)
        self._cache_ttl_seconds = int(
            getenv("CACHE_TTL_SECONDS", str(DEFAULT_CACHE_TTL_SECONDS))
        )
        self._recent_events_limit = int(
            getenv("RECENT_EVENTS_LIMIT", str(DEFAULT_RECENT_EVENTS_LIMIT))
        )

    def get_twin_state(self, patient_id: UUID) -> TwinStateResponse:
        """Return a patient's twin state using Redis first, then PostgreSQL."""
        cache_key = twin_state_key(patient_id)
        with suppress(RedisError):
            cached_state = self._redis.get(cache_key)
            if cached_state:
                return TwinStateResponse.model_validate_json(cached_state)

        twin_state = self._twin_states.get_by_patient_id(patient_id)
        if twin_state is None:
            return self._default_twin_state()

        state = TwinStateResponse(
            glucose=twin_state.glucose,
            insulin_sensitivity=twin_state.insulin_sensitivity,
            risk_state=RiskState(twin_state.risk_state),
        )
        self._cache_twin_state(patient_id, state)
        return state

    def save_twin_state(
        self,
        patient_id: UUID,
        state: TwinStateResponse,
    ) -> TwinStateResponse:
        """Persist a twin state and write it through to Redis."""
        self._patients.get_or_create(patient_id)
        self._twin_states.upsert(patient_id, state)
        self._session.commit()
        self._cache_twin_state(patient_id, state)
        return state

    def save_event(
        self,
        event: EventRequest | NormalizedEvent | Mapping[str, object],
    ) -> Event:
        """Persist an event and refresh the recent-events cache."""
        patient_id = self._extract_uuid(event, "patient_id")
        self._patients.get_or_create(patient_id)
        persisted_event = self._events.add(
            patient_id=patient_id,
            glucose=self._extract_float(event, "glucose"),
            insulin=self._extract_float(event, "insulin"),
            carbs=self._extract_float(event, "carbs"),
            event_timestamp=self._extract_timestamp(event),
        )
        self._session.commit()
        self._cache_recent_events(patient_id)
        return persisted_event

    def save_simulation(
        self,
        patient_id: UUID,
        insulin_adjustment: float,
        simulation_result: SimulationResponse,
    ) -> SimulationResponse:
        """Persist a simulation result."""
        self._patients.get_or_create(patient_id)
        self._simulations.add(
            patient_id=patient_id,
            insulin_adjustment=insulin_adjustment,
            simulation_result=simulation_result,
        )
        self._session.commit()
        return simulation_result

    def get_recent_events(self, patient_id: UUID) -> list[dict[str, object]]:
        """Return recent events using Redis first, then PostgreSQL."""
        cache_key = recent_events_key(patient_id)
        with suppress(RedisError, json.JSONDecodeError):
            cached_events = self._redis.get(cache_key)
            if cached_events:
                return list(json.loads(cached_events))

        events = self._events.get_recent_by_patient_id(
            patient_id,
            limit=self._recent_events_limit,
        )
        serialized_events = [self._serialize_event(event) for event in events]
        self._cache_serialized_recent_events(patient_id, serialized_events)
        return serialized_events

    def _cache_twin_state(
        self,
        patient_id: UUID,
        state: TwinStateResponse,
    ) -> None:
        """Write a twin state snapshot to Redis."""
        payload = state.model_dump_json()
        with suppress(RedisError):
            self._redis.set(
                twin_state_key(patient_id),
                payload,
                ex=self._cache_ttl_seconds,
            )

    def _cache_recent_events(self, patient_id: UUID) -> None:
        """Refresh a patient's recent-events cache from PostgreSQL."""
        events = self._events.get_recent_by_patient_id(
            patient_id,
            limit=self._recent_events_limit,
        )
        self._cache_serialized_recent_events(
            patient_id,
            [self._serialize_event(event) for event in events],
        )

    def _cache_serialized_recent_events(
        self,
        patient_id: UUID,
        events: list[dict[str, object]],
    ) -> None:
        """Write serialized recent events to Redis."""
        with suppress(RedisError):
            self._redis.set(
                recent_events_key(patient_id),
                json.dumps(events),
                ex=self._cache_ttl_seconds,
            )

    @staticmethod
    def _default_twin_state() -> TwinStateResponse:
        """Return the default twin state for a patient with no persisted state."""
        return TwinStateResponse(
            glucose=DEFAULT_GLUCOSE,
            insulin_sensitivity=DEFAULT_INSULIN_SENSITIVITY,
            risk_state=RiskState.LOW,
        )

    @staticmethod
    def _serialize_event(event: Event) -> dict[str, object]:
        """Serialize a persisted event for cache storage."""
        return {
            "id": str(event.id),
            "patient_id": str(event.patient_id),
            "glucose": event.glucose,
            "insulin": event.insulin,
            "carbs": event.carbs,
            "event_timestamp": event.event_timestamp.isoformat(),
            "created_at": event.created_at.isoformat()
            if event.created_at is not None
            else None,
        }

    @staticmethod
    def _extract_uuid(
        event: EventRequest | Mapping[str, object],
        field_name: str,
    ) -> UUID:
        """Extract a UUID field from an event model or mapping."""
        if isinstance(event, EventRequest):
            return getattr(event, field_name)

        value = event[field_name]
        if isinstance(value, UUID):
            return value
        if isinstance(value, str):
            return UUID(value)
        raise TypeError(f"{field_name} must be a UUID.")

    @staticmethod
    def _extract_float(
        event: EventRequest | Mapping[str, object],
        field_name: str,
    ) -> float:
        """Extract a float field from an event model or mapping."""
        if isinstance(event, EventRequest):
            return float(getattr(event, field_name))

        value = event[field_name]
        if not isinstance(value, int | float):
            raise TypeError(f"{field_name} must be numeric.")
        return float(value)

    @staticmethod
    def _extract_timestamp(
        event: EventRequest | Mapping[str, object],
    ) -> datetime:
        """Extract the event timestamp from an event model or mapping."""
        if isinstance(event, EventRequest):
            return event.timestamp

        value = event["timestamp"]
        if not isinstance(value, datetime):
            raise TypeError("timestamp must be a datetime.")
        return value

    def save_agent_log(
        self,
        patient_id: UUID,
        agent: str,
        event: str,
        state: str = "complete",
    ) -> None:
        """Persist an agent execution log in the database."""
        from app.models.agent_log import AgentLog
        log_entry = AgentLog(
            patient_id=patient_id,
            agent=agent,
            event=event,
            state=state,
        )
        self._session.add(log_entry)
        self._session.commit()
