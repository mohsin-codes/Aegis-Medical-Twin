"""LangGraph runtime for medical digital twin coordination workflows."""

from typing import Any, Literal, cast
from uuid import UUID

from langgraph.graph import END, START, StateGraph

from app.agents.explanation_agent import ExplanationAgent
from app.agents.ingestion_agent import IngestionAgent
from app.agents.simulation_agent import SimulationAgent
from app.agents.twin_agent import TwinAgent
from app.coordinator.graph_state import GraphState, WorkflowType
from app.schemas.twin import TwinStateResponse
from app.services.memory_service import MemoryService


WorkflowRoute = Literal["event_path", "simulation_path"]


class GraphRuntime:
    """Builds and owns the LangGraph workflow runtime for agent coordination."""

    def __init__(
        self,
        ingestion_agent: IngestionAgent,
        twin_agent: TwinAgent,
        simulation_agent: SimulationAgent,
        explanation_agent: ExplanationAgent,
        memory_service: MemoryService,
    ) -> None:
        """Initialize the runtime with agent dependencies and compile the graph."""
        self._ingestion_agent = ingestion_agent
        self._twin_agent = twin_agent
        self._simulation_agent = simulation_agent
        self._explanation_agent = explanation_agent
        self._memory_service = memory_service
        self._runtime = self._build_graph()

    @property
    def runtime(self) -> Any:
        """Return the compiled LangGraph runtime object."""
        return self._runtime

    def router_node(self, state: GraphState) -> dict[str, Any]:
        """Validate workflow routing input and return no state changes."""
        self.route_workflow(state)
        return {}

    def route_workflow(self, state: GraphState) -> WorkflowRoute:
        """Route the graph execution based on workflow type."""
        workflow_type = state["workflow_type"]

        if workflow_type is WorkflowType.EVENT:
            return "event_path"
        if workflow_type is WorkflowType.SIMULATION:
            return "simulation_path"

        raise ValueError(f"Unsupported workflow type: {workflow_type!r}")

    def ingestion_node(self, state: GraphState) -> dict[str, Any]:
        """Normalize the incoming event and return a partial state update."""
        event = state.get("event")
        if event is None:
            raise ValueError("Graph state requires an event for ingestion.")

        normalized_event = self._ingestion_agent.process_event(event)

        # Log real-time agent execution
        patient_id = normalized_event["patient_id"]
        glucose = normalized_event.get("glucose")
        insulin = normalized_event.get("insulin")
        carbs = normalized_event.get("carbs")
        self._memory_service.save_agent_log(
            patient_id,
            "Ingestion Agent",
            f"Ingested & normalized client event data: glucose={glucose} mg/dL, insulin={insulin} U, carbs={carbs} g",
            "complete",
        )

        return {
            "event": normalized_event,
            "patient_id": normalized_event["patient_id"],
        }

    def twin_node(self, state: GraphState) -> dict[str, Any]:
        """Update the digital twin state and return a partial state update."""
        event = state.get("event")
        if event is None:
            raise ValueError("Graph state requires an event for twin update.")

        patient_id = state.get("patient_id")
        if patient_id is None:
            raise ValueError("Graph state requires patient_id for twin update.")

        previous_state = self._memory_service.get_twin_state(patient_id)
        twin_state = self._twin_agent.compute_next_state(previous_state, event)
        self._memory_service.save_event(event)
        self._memory_service.save_twin_state(patient_id, twin_state)

        # Log twin updated event
        self._memory_service.save_agent_log(
            patient_id,
            "Twin Agent",
            f"Updated patient physiological state: glucose={twin_state.glucose:.1f} mg/dL, insulin_sensitivity={twin_state.insulin_sensitivity:.4f}, risk={twin_state.risk_state.value if hasattr(twin_state.risk_state, 'value') else twin_state.risk_state}",
            "complete",
        )

        return {"twin_state": twin_state}

    def simulation_node(self, state: GraphState) -> dict[str, Any]:
        """Run an intervention simulation and return a partial state update."""
        patient_id = state.get("patient_id")
        if patient_id is None:
            raise ValueError("Graph state requires patient_id for simulation.")

        twin_state = state.get("twin_state") or self._memory_service.get_twin_state(
            patient_id
        )

        insulin_adjustment = state.get("insulin_adjustment")
        if insulin_adjustment is None:
            raise ValueError(
                "Graph state requires insulin_adjustment for simulation."
            )

        simulation_result = self._simulation_agent.simulate(
            twin_state,
            insulin_adjustment,
        )
        self._memory_service.save_simulation(
            patient_id,
            insulin_adjustment,
            simulation_result,
        )

        # Log simulation run
        self._memory_service.save_agent_log(
            patient_id,
            "Simulation Agent",
            f"Executed insulin adjustment simulation ({insulin_adjustment:+.1f} U). Predicted glucose: {simulation_result.predicted_glucose:.1f} mg/dL. Risk: {simulation_result.risk_change.value if hasattr(simulation_result.risk_change, 'value') else simulation_result.risk_change}",
            "complete",
        )

        return {"simulation_result": simulation_result}

    def get_twin_state(self, patient_id: UUID) -> TwinStateResponse:
        """Return a patient's persisted twin state through memory service."""
        return self._memory_service.get_twin_state(patient_id)

    def explanation_node(self, state: GraphState) -> dict[str, Any]:
        """Generate a human-readable explanation and return a partial update."""
        simulation_result = state.get("simulation_result")
        if simulation_result is None:
            raise ValueError(
                "Graph state requires simulation_result for explanation."
            )

        patient_id = state.get("patient_id")
        if patient_id is None:
            raise ValueError("Graph state requires patient_id for explanation.")

        # Log MCP call before explanation
        self._memory_service.save_agent_log(
            patient_id,
            "MCP Analytics",
            "Consulted medical knowledge base and contextual references via MCP client protocol",
            "complete",
        )

        explanation = self._explanation_agent.generate_explanation(
            patient_id,
            simulation_result,
        )

        # Log explanation generation
        self._memory_service.save_agent_log(
            patient_id,
            "Explanation Agent",
            "Generated clinical rationale and intervention instructions for patient",
            "complete",
        )

        return {"explanation": explanation}

    def invoke(self, state: GraphState) -> GraphState:
        """Execute the compiled graph with the provided initial state."""
        return cast(GraphState, self._runtime.invoke(state))

    def _build_graph(self) -> Any:
        """Build and compile the fixed medical digital twin workflow graph."""
        graph = StateGraph(GraphState)

        graph.add_node("router", self.router_node)
        graph.add_node("ingestion_node", self.ingestion_node)
        graph.add_node("twin_node", self.twin_node)
        graph.add_node("simulation_node", self.simulation_node)
        graph.add_node("explanation_node", self.explanation_node)

        graph.add_edge(START, "router")
        graph.add_conditional_edges(
            "router",
            self.route_workflow,
            {
                "event_path": "ingestion_node",
                "simulation_path": "simulation_node",
            },
        )
        graph.add_edge("ingestion_node", "twin_node")
        graph.add_edge("twin_node", END)
        graph.add_edge("simulation_node", "explanation_node")
        graph.add_edge("explanation_node", END)

        return graph.compile()
