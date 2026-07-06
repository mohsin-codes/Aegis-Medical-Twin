"""MCP client abstraction for tool invocation."""

from collections.abc import Callable
from typing import Any, Protocol

from app.mcp.servers import analytics_server


ToolHandler = Callable[[dict[str, Any]], dict[str, Any]]


class MCPTransport(Protocol):
    """Transport contract used by the MCP client abstraction."""

    def invoke_tool(
        self,
        server_name: str,
        tool_name: str,
        arguments: dict[str, Any],
    ) -> Any:
        """Invoke a tool on an MCP-compatible server."""


class InProcessMCPTransport:
    """In-process MCP transport for local capability-isolated tool servers."""

    def __init__(self) -> None:
        """Initialize the local MCP tool registry."""
        self._tools: dict[str, dict[str, ToolHandler]] = {
            analytics_server.SERVER_NAME: {
                "calculate_glucose_trend": analytics_server.calculate_glucose_trend,
                "detect_anomaly": analytics_server.detect_anomaly,
                "summarize_recent_events": analytics_server.summarize_recent_events,
            }
        }

    def invoke_tool(
        self,
        server_name: str,
        tool_name: str,
        arguments: dict[str, Any],
    ) -> Any:
        """Invoke a registered in-process MCP tool."""
        try:
            tool = self._tools[server_name][tool_name]
        except KeyError as exc:
            raise ValueError(
                f"MCP tool '{server_name}.{tool_name}' is not registered."
            ) from exc

        return tool(arguments)


class MCPClient:
    """Application-facing abstraction for invoking MCP tools."""

    def __init__(self, transport: MCPTransport) -> None:
        """Initialize the client with an MCP transport implementation."""
        self._transport = transport

    def invoke_tool(
        self,
        server_name: str,
        tool_name: str,
        arguments: dict[str, Any] | None = None,
    ) -> Any:
        """Invoke a named MCP tool through the configured transport."""
        return self._transport.invoke_tool(
            server_name=server_name,
            tool_name=tool_name,
            arguments=arguments or {},
        )
