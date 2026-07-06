"""Agent skeleton for running medical digital twin simulations."""

from math import isfinite

from app.schemas.simulation import RiskChange, SimulationResponse
from app.schemas.twin import RiskState, TwinStateResponse


MINIMUM_GLUCOSE = 1.0
RISK_RANK: dict[RiskState, int] = {
    RiskState.LOW: 0,
    RiskState.MEDIUM: 1,
    RiskState.HIGH: 2,
}


class SimulationAgent:
    """Coordinates intervention scenario simulations for the digital twin."""

    def simulate(
        self,
        twin_state: TwinStateResponse,
        insulin_adjustment: float,
    ) -> SimulationResponse:
        """Simulate an intervention scenario against a twin state."""
        if not isfinite(insulin_adjustment):
            raise ValueError("insulin_adjustment must be a finite number.")

        predicted_glucose = max(
            MINIMUM_GLUCOSE,
            twin_state.glucose
            - (insulin_adjustment * twin_state.insulin_sensitivity),
        )
        predicted_risk_state = self._calculate_risk_state(predicted_glucose)

        return SimulationResponse(
            predicted_glucose=predicted_glucose,
            risk_change=self._calculate_risk_change(
                original_risk_state=twin_state.risk_state,
                predicted_risk_state=predicted_risk_state,
            ),
        )

    @staticmethod
    def _calculate_risk_state(glucose: float) -> RiskState:
        """Calculate predicted risk state from glucose thresholds."""
        if glucose < 70 or glucose > 180:
            return RiskState.HIGH
        if glucose <= 140:
            return RiskState.LOW
        return RiskState.MEDIUM

    @staticmethod
    def _calculate_risk_change(
        original_risk_state: RiskState,
        predicted_risk_state: RiskState,
    ) -> RiskChange:
        """Compare original and predicted risk states."""
        original_rank = RISK_RANK[original_risk_state]
        predicted_rank = RISK_RANK[predicted_risk_state]

        if predicted_rank < original_rank:
            return RiskChange.LOWER
        if predicted_rank > original_rank:
            return RiskChange.HIGHER
        return RiskChange.SAME
