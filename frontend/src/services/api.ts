import type {
  ApiSimulationResponse,
  ApiTwinStateResponse,
  PatientEvent,
  SimulationResult,
  AgentActivity,
} from "../types";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");
const PATIENT_ID = import.meta.env.VITE_PATIENT_ID ?? "00000000-0000-0000-0000-000000000001";
const AUTH_TOKEN = import.meta.env.VITE_AUTH_TOKEN;

type RequestOptions = {
  method?: "GET" | "POST";
  body?: unknown;
  query?: Record<string, string>;
  signal?: AbortSignal;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const url = new URL(`${API_BASE_URL}${path}`);

  Object.entries(options.query ?? {}).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  const headers = new Headers({ Accept: "application/json" });
  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  
  const token = localStorage.getItem("token");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  } else if (AUTH_TOKEN) {
    headers.set("Authorization", `Bearer ${AUTH_TOKEN}`);
  }

  const response = await fetch(url, {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  });

  if (!response.ok) {
    throw new Error(await readError(response));
  }

  return (await response.json()) as T;
}

async function readError(response: Response) {
  try {
    const payload = (await response.json()) as { detail?: unknown };
    if (typeof payload.detail === "string") {
      return payload.detail;
    }
  } catch {
    // Use the status text below when the server does not return JSON.
  }

  return `${response.status} ${response.statusText}`.trim();
}

export const api = {
  baseUrl: API_BASE_URL,
  patientId: PATIENT_ID,

  healthCheck(signal?: AbortSignal) {
    return request<{ status: string }>("/health", { signal });
  },

  getReadyStatus(signal?: AbortSignal) {
    return request<{
      status: string;
      components: { database: string; redis: string; rabbitmq: string };
    }>("/ready", { signal });
  },

  getState(patientId: string, signal?: AbortSignal) {
    return request<ApiTwinStateResponse>("/state", {
      query: { patient_id: patientId },
      signal,
    });
  },

  updateEvent(patientId: string, payload: PatientEvent) {
    return request<ApiTwinStateResponse>("/events", {
      method: "POST",
      body: {
        patient_id: patientId,
        glucose: payload.glucose,
        insulin: payload.insulin,
        carbs: payload.carbs,
        timestamp: new Date().toISOString(),
      },
    });
  },

  async simulate(patientId: string, payload: { insulinAdjustment: number }): Promise<SimulationResult> {
    const response = await request<ApiSimulationResponse>("/simulate", {
      method: "POST",
      body: {
        patient_id: patientId,
        insulin_adjustment: payload.insulinAdjustment,
      },
    });

    return {
      predictedGlucose: response.simulation.predicted_glucose,
      riskChange: response.simulation.risk_change,
      explanation: response.explanation,
    };
  },

  getLogs(patientId: string, signal?: AbortSignal) {
    return request<AgentActivity[]>("/logs", {
      query: { patient_id: patientId },
      signal,
    });
  },

  login(body: unknown) {
    return request<{
      access_token: string;
      token_type: string;
      role: string;
      username: string;
      patient_id: string | null;
      assigned_patient_ids: string[];
    }>("/auth/login", {
      method: "POST",
      body,
    });
  },

  register(body: unknown) {
    return request<{
      status: string;
      message: string;
      user_id: string;
      patient_id: string | null;
    }>("/auth/register", {
      method: "POST",
      body,
    });
  },

  demoLogin(body: unknown) {
    return request<{
      access_token: string;
      token_type: string;
      role: string;
      username: string;
      patient_id: string | null;
      assigned_patient_ids: string[];
    }>("/auth/demo-login", {
      method: "POST",
      body,
    });
  },

  assignPatient(body: unknown) {
    return request<{ status: string; message: string }>("/doctor/assign", {
      method: "POST",
      body,
    });
  },
};
