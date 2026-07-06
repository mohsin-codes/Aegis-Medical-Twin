import { FormEvent, useState } from "react";
import { Bot, Play, Sparkles } from "lucide-react";
import type { SimulationResult } from "../types";

type SimulationPanelProps = {
  simulation: SimulationResult | null;
  onRunSimulation: (insulinAdjustment: number) => Promise<void>;
  isSimulating: boolean;
  disabled: boolean;
};

export function SimulationPanel({ simulation, onRunSimulation, isSimulating, disabled }: SimulationPanelProps) {
  const [adjustment, setAdjustment] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onRunSimulation(Number(adjustment));
  };

  return (
    <article className="glass-panel animate-slide-up rounded-lg p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Simulation Panel</h2>
          <p className="mt-1 text-sm text-slate-400">Evaluate insulin strategy before intervention.</p>
        </div>
        <Bot className="h-5 w-5 text-cyan-200" />
      </div>

      <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto]">
        <label className="grid gap-2 text-sm text-slate-300">
          Insulin adjustment
          <input
            className="field"
            type="number"
            step="0.1"
            min="-8"
            max="12"
            value={adjustment}
            onChange={(event) => setAdjustment(event.target.value)}
          />
        </label>
        <button
          type="submit"
          disabled={isSimulating || disabled || !adjustment}
          className="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-500 px-5 text-sm font-semibold text-white transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-70"
        >
          <Play className="h-4 w-4" />
          {isSimulating ? "Running" : "Run Simulation"}
        </button>
      </form>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-cyan-200/10 bg-slate-950/35 p-4">
          <p className="text-xs font-medium uppercase text-slate-500">Predicted Glucose</p>
          <p className="mt-3 text-3xl font-semibold text-white">
            {simulation ? `${simulation.predictedGlucose} mg/dL` : "--"}
          </p>
        </div>
        <div className="rounded-lg border border-cyan-200/10 bg-slate-950/35 p-4">
          <p className="text-xs font-medium uppercase text-slate-500">Risk Change</p>
          <p className="mt-3 text-2xl font-semibold text-cyan-100">{simulation?.riskChange ?? "--"}</p>
        </div>
      </div>

      <div className="mt-4 flex gap-3 rounded-lg border border-cyan-200/10 bg-cyan-300/7 p-4">
        <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-cyan-200" />
        <p className="text-sm leading-6 text-slate-300">
          {simulation?.explanation ?? "Run a simulation to request an explanation from the backend."}
        </p>
      </div>
    </article>
  );
}
