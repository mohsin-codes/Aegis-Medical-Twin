import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../services/api";
import type {
  AgentActivity,
  ApiRiskState,
  ApiTwinStateResponse,
  BackendStatus,
  ChartPoint,
  PatientEvent,
  SimulationResult,
  TwinState,
} from "../types";

const agentNames = [
  "Ingestion Agent",
  "Twin Agent",
  "Simulation Agent",
  "MCP Analytics",
  "Explanation Agent",
];

const riskLabels: Record<ApiRiskState, TwinState["riskState"]> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

const riskChangeLabels: Record<"lower" | "same" | "higher", string> = {
  lower: "Lower",
  same: "Same",
  higher: "Higher",
};

function toTwinState(response: ApiTwinStateResponse, previous?: TwinState): TwinState {
  return {
    glucose: response.glucose,
    insulinSensitivity: response.insulin_sensitivity,
    riskState: riskLabels[response.risk_state],
    trend: previous ? Math.round(response.glucose - previous.glucose) : 0,
    activeAgents: agentNames.length,
  };
}

function toChartPoint(state: TwinState): ChartPoint {
  return {
    time: new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date()),
    glucose: Math.round(state.glucose),
  };
}

function initialActivity(): AgentActivity[] {
  return agentNames.map((agent) => ({
    agent,
    event: "Waiting for backend response",
    time: "Pending",
    state: "waiting",
  }));
}

function completeActivity(event: string): AgentActivity[] {
  return agentNames.map((agent) => ({
    agent,
    event,
    time: "Just now",
    state: "complete",
  }));
}

function errorActivity(message: string): AgentActivity[] {
  return agentNames.map((agent, index) => ({
    agent,
    event: index === 0 ? message : "Blocked by upstream API error",
    time: "Just now",
    state: "error",
  }));
}

export function useMedicalApi(patientId: string | null) {
  const [backendStatus, setBackendStatus] = useState<BackendStatus>("checking");
  const [twinState, setTwinState] = useState<TwinState | null>(null);
  const [chartData, setChartData] = useState<ChartPoint[]>([]);
  const [simulation, setSimulation] = useState<SimulationResult | null>(null);
  const [activity, setActivity] = useState<AgentActivity[]>(initialActivity);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);

  const refreshState = useCallback(async (signal?: AbortSignal) => {
    if (!patientId) return;
    try {
      const response = await api.getState(patientId, signal);
      setTwinState((previous) => {
        const next = toTwinState(response, previous ?? undefined);
        setChartData((points) => [...points.slice(-11), toChartPoint(next)]);
        return next;
      });

      // Fetch real backend agent activity logs
      const logs = await api.getLogs(patientId, signal);
      if (logs && logs.length > 0) {
        setActivity(logs);
      }
    } catch (e) {
      console.error("Failed to sync backend state or logs:", e);
    }
  }, [patientId]);

  const checkBackend = useCallback(async (signal?: AbortSignal) => {
    try {
      await api.healthCheck(signal);
      if (signal?.aborted) return false;
      setBackendStatus("online");
      return true;
    } catch (e: any) {
      if (signal?.aborted || e?.name === "AbortError") {
        return false;
      }
      setBackendStatus("offline");
      return false;
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      if (!patientId) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setError(null);

      try {
        const isOnline = await checkBackend(controller.signal);
        if (controller.signal.aborted) return;

        if (!isOnline) {
          setError(`Backend is offline or unreachable at ${api.baseUrl}.`);
          setActivity(errorActivity("Backend health check failed"));
          setIsLoading(false);
          return;
        }

        await refreshState(controller.signal);
      } catch (apiError: any) {
        if (controller.signal.aborted || apiError?.name === "AbortError") return;
        const message = apiError instanceof Error ? apiError.message : "Unable to load twin state.";
        setError(message);
        setActivity(errorActivity(message));
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadDashboard();

    return () => controller.abort();
  }, [patientId, checkBackend, refreshState]);

  const updateTwin = async (event: PatientEvent) => {
    if (!patientId) return;
    setIsUpdating(true);
    setError(null);
    setActivity(agentNames.map((agent) => ({ agent, event: "Processing patient event", time: "Now", state: "active" })));

    try {
      const response = await api.updateEvent(patientId, event);
      const next = toTwinState(response, twinState ?? undefined);
      setTwinState(next);
      setChartData((points) => [...points.slice(-11), toChartPoint(next)]);
      await refreshState();
    } catch (apiError) {
      const message = apiError instanceof Error ? apiError.message : "Unable to update twin.";
      setError(message);
      setActivity(errorActivity(message));
    } finally {
      setIsUpdating(false);
    }
  };

  const runSimulation = async (insulinAdjustment: number) => {
    if (!patientId) return;
    setIsSimulating(true);
    setError(null);
    setActivity(agentNames.map((agent) => ({ agent, event: "Running intervention simulation", time: "Now", state: "active" })));

    try {
      const result = await api.simulate(patientId, { insulinAdjustment });
      const riskChange = result.riskChange.toLowerCase() as "lower" | "same" | "higher";
      const formattedResult = {
        ...result,
        predictedGlucose: Math.round(result.predictedGlucose),
        riskChange: riskChangeLabels[riskChange] ?? result.riskChange,
      };
      setSimulation(formattedResult);
      setChartData((points) =>
        points.map((point, index) =>
          index === points.length - 1 ? { ...point, predicted: formattedResult.predictedGlucose } : point,
        ),
      );
      await refreshState();
    } catch (apiError) {
      const message = apiError instanceof Error ? apiError.message : "Unable to run simulation.";
      setError(message);
      setActivity(errorActivity(message));
    } finally {
      setIsSimulating(false);
    }
  };

  const metrics = useMemo(
    () => ({
      currentGlucose: twinState?.glucose ?? null,
      riskLevel: twinState?.riskState ?? null,
      glucoseTrend: twinState?.trend ?? null,
      activeAgents: backendStatus === "online" ? agentNames.length : 0,
    }),
    [backendStatus, twinState],
  );

  return {
    backendStatus,
    twinState,
    chartData,
    simulation,
    activity,
    metrics,
    error,
    isLoading,
    isUpdating,
    isSimulating,
    updateTwin,
    runSimulation,
  };
}
