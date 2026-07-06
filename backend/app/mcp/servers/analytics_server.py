"""Analytics MCP server scaffold."""

from typing import Any


SERVER_NAME = "analytics"


def calculate_glucose_trend(arguments: dict[str, Any]) -> dict[str, Any]:
    """Calculate glucose trend from event data."""
    recent_events = _recent_events(arguments)
    if len(recent_events) < 2:
        return {"trend": "insufficient_data"}

    first_glucose = _event_glucose(recent_events[-1])
    latest_glucose = _event_glucose(recent_events[0])
    if latest_glucose is None or first_glucose is None:
        return {"trend": "insufficient_data"}

    if latest_glucose > first_glucose:
        return {"trend": "increasing"}
    if latest_glucose < first_glucose:
        return {"trend": "decreasing"}
    return {"trend": "stable"}


def detect_anomaly(arguments: dict[str, Any]) -> dict[str, Any]:
    """Detect anomalous glucose or event patterns."""
    recent_events = _recent_events(arguments)
    has_anomaly = any(
        glucose is not None and (glucose < 70 or glucose > 180)
        for glucose in (_event_glucose(event) for event in recent_events)
    )
    return {
        "has_anomaly": has_anomaly,
        "status": "anomaly detected" if has_anomaly else "no anomaly detected",
    }


def summarize_recent_events(arguments: dict[str, Any]) -> dict[str, Any]:
    """Summarize recent patient events."""
    recent_events = _recent_events(arguments)
    if not recent_events:
        return {"summary": "No recent events available."}

    trend = calculate_glucose_trend(arguments)["trend"]
    return {
        "summary": f"{len(recent_events)} recent event(s) available; trend is {trend}."
    }


def _recent_events(arguments: dict[str, Any]) -> list[dict[str, Any]]:
    """Extract recent events from tool arguments."""
    recent_events = arguments.get("recent_events", [])
    if not isinstance(recent_events, list):
        return []
    return [event for event in recent_events if isinstance(event, dict)]


def _event_glucose(event: dict[str, Any]) -> float | None:
    """Extract glucose from an event payload."""
    glucose = event.get("glucose")
    if isinstance(glucose, int | float):
        return float(glucose)
    return None
