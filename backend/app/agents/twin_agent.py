"""Agent for computing medical digital twin state transitions."""

from typing import Mapping

from app.schemas.event import EventRequest
from app.schemas.twin import RiskState, TwinStateResponse


DEFAULT_GLUCOSE = 100.0
DEFAULT_INSULIN_SENSITIVITY = 15.0


class TwinAgent:
    """Computes next digital twin state without owning persistence."""

    def compute_next_state(
        self,
        previous_state: TwinStateResponse,
        event: EventRequest | Mapping[str, object],
    ) -> TwinStateResponse:
        """Compute the next twin state from a previous state and event."""
        glucose = self._extract_glucose(event)
        return TwinStateResponse(
            glucose=glucose,
            insulin_sensitivity=previous_state.insulin_sensitivity,
            risk_state=self._calculate_risk_state(glucose),
        )

    @staticmethod
    def _calculate_risk_state(glucose: float) -> RiskState:
        """Calculate risk state from glucose boundaries."""
        if glucose < 70 or glucose > 180:
            return RiskState.HIGH
        return RiskState.LOW

    @staticmethod
    def _extract_glucose(event: EventRequest | Mapping[str, object]) -> float:
        """Extract glucose from a validated event model or normalized mapping."""
        if isinstance(event, EventRequest):
            return event.glucose

        glucose = event["glucose"]
        if not isinstance(glucose, int | float):
            raise TypeError("event glucose must be numeric.")
        return float(glucose)
