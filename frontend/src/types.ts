export type ApiRiskState = "low" | "medium" | "high";
export type RiskState = "Low" | "Medium" | "High";

export type BackendStatus = "checking" | "online" | "offline";

export type TwinState = {
  glucose: number;
  insulinSensitivity: number;
  riskState: RiskState;
  trend: number;
  activeAgents: number;
};

export type PatientEvent = {
  glucose: number;
  insulin: number;
  carbs: number;
};

export type SimulationResult = {
  predictedGlucose: number;
  riskChange: string;
  explanation: string;
};

export type ChartPoint = {
  time: string;
  glucose: number;
  predicted?: number;
};

export type ApiTwinStateResponse = {
  glucose: number;
  insulin_sensitivity: number;
  risk_state: ApiRiskState;
};

export type ApiSimulationResponse = {
  simulation: {
    predicted_glucose: number;
    risk_change: "lower" | "same" | "higher";
  };
  explanation: string;
};

export type AgentActivity = {
  agent: string;
  event: string;
  time: string;
  state: "waiting" | "active" | "complete" | "error";
};
