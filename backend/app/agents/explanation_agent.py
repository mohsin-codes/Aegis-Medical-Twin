"""Agent skeleton for explaining medical digital twin simulation results."""

from typing import Any
from uuid import UUID

from app.mcp.client import MCPClient
from app.schemas.simulation import RiskChange, SimulationResponse
from app.services.memory_service import MemoryService


RISK_CHANGE_MESSAGES: dict[RiskChange, str] = {
    RiskChange.LOWER: "decreased",
    RiskChange.SAME: "remained unchanged",
    RiskChange.HIGHER: "increased",
}
MIN_EVENTS_FOR_TREND_ANALYSIS = 3
ANOMALY_DELTA_THRESHOLD = 40.0


class ExplanationAgent:
    """Coordinates generation of human-readable simulation explanations."""

    def __init__(
        self,
        mcp_client: MCPClient,
        memory_service: MemoryService,
    ) -> None:
        """Initialize the explanation agent with MCP and memory dependencies."""
        self._mcp_client = mcp_client
        self._memory_service = memory_service

    def generate_explanation(
        self,
        patient_id: UUID,
        simulation_result: SimulationResponse,
    ) -> str:
        """Convert a simulation result into an enriched explanation."""
        recent_events = self._memory_service.get_recent_events(patient_id)
        tool_input = {"recent_events": recent_events}
        tool_outputs: dict[str, Any] = {}

        if self.should_run_trend_analysis(recent_events):
            tool_outputs["trend_summary"] = self._mcp_client.invoke_tool(
                server_name="analytics",
                tool_name="summarize_recent_events",
                arguments=tool_input,
            )

        if self.should_run_anomaly_detection(recent_events):
            tool_outputs["anomaly_status"] = self._mcp_client.invoke_tool(
                server_name="analytics",
                tool_name="detect_anomaly",
                arguments=tool_input,
            )

        risk_message = RISK_CHANGE_MESSAGES[simulation_result.risk_change]
        explanation_parts = [
            f"Predicted glucose is {simulation_result.predicted_glucose} mg/dL. "
            f"Clinical risk has {risk_message}."
        ]

        if "trend_summary" in tool_outputs:
            explanation_parts.append(
                f"Trend summary: "
                f"{self._extract_trend_summary(tool_outputs['trend_summary'])}"
            )

        if "anomaly_status" in tool_outputs:
            explanation_parts.append(
                f"Anomaly status: "
                f"{self._extract_anomaly_status(tool_outputs['anomaly_status'])}."
            )

        return " ".join(explanation_parts)

    @staticmethod
    def should_run_trend_analysis(
        recent_events: list[dict[str, Any]],
    ) -> bool:
        """Return whether recent events are sufficient for trend analysis."""
        return len(recent_events) >= MIN_EVENTS_FOR_TREND_ANALYSIS

    @staticmethod
    def should_run_anomaly_detection(
        recent_events: list[dict[str, Any]],
    ) -> bool:
        """Return whether glucose deltas warrant anomaly detection."""
        glucose_values = [
            glucose
            for glucose in (
                ExplanationAgent._extract_event_glucose(event)
                for event in recent_events
            )
            if glucose is not None
        ]

        return any(
            abs(current_glucose - previous_glucose) > ANOMALY_DELTA_THRESHOLD
            for previous_glucose, current_glucose in zip(
                glucose_values,
                glucose_values[1:],
                strict=False,
            )
        )

    @staticmethod
    def _extract_trend_summary(tool_output: Any) -> str:
        """Extract a trend summary from an MCP tool response."""
        if isinstance(tool_output, dict) and isinstance(
            tool_output.get("summary"),
            str,
        ):
            return tool_output["summary"]
        return "Unavailable."

    @staticmethod
    def _extract_anomaly_status(tool_output: Any) -> str:
        """Extract anomaly status from an MCP tool response."""
        if isinstance(tool_output, dict) and isinstance(
            tool_output.get("status"),
            str,
        ):
            return tool_output["status"]
        return "Unavailable"

    @staticmethod
    def _extract_event_glucose(event: dict[str, Any]) -> float | None:
        """Extract glucose from a recent event payload."""
        glucose = event.get("glucose")
        if isinstance(glucose, int | float):
            return float(glucose)
        return None
