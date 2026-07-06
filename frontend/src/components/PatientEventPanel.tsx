import { FormEvent, useState } from "react";
import { RefreshCw, Send } from "lucide-react";
import type { PatientEvent } from "../types";

type PatientEventPanelProps = {
  onSubmit: (event: PatientEvent) => Promise<void>;
  isUpdating: boolean;
  disabled: boolean;
};

export function PatientEventPanel({ onSubmit, isUpdating, disabled }: PatientEventPanelProps) {
  const [form, setForm] = useState({ glucose: "", insulin: "", carbs: "" });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onSubmit({
      glucose: Number(form.glucose),
      insulin: Number(form.insulin),
      carbs: Number(form.carbs),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="glass-panel animate-slide-up rounded-lg p-5">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Patient Event Input</h2>
          <p className="mt-1 text-sm text-slate-400">Stream a new observation into the twin.</p>
        </div>
        <RefreshCw className={`h-5 w-5 text-cyan-200 ${isUpdating ? "animate-spin" : ""}`} />
      </div>

      <div className="grid gap-4">
        <label className="grid gap-2 text-sm text-slate-300">
          Glucose
          <input
            className="field"
            type="number"
            min="40"
            max="400"
            placeholder="mg/dL"
            value={form.glucose}
            onChange={(event) => setForm((current) => ({ ...current, glucose: event.target.value }))}
          />
        </label>
        <label className="grid gap-2 text-sm text-slate-300">
          Insulin
          <input
            className="field"
            type="number"
            min="0"
            max="30"
            step="0.1"
            placeholder="units"
            value={form.insulin}
            onChange={(event) => setForm((current) => ({ ...current, insulin: event.target.value }))}
          />
        </label>
        <label className="grid gap-2 text-sm text-slate-300">
          Carbs
          <input
            className="field"
            type="number"
            min="0"
            max="220"
            placeholder="grams"
            value={form.carbs}
            onChange={(event) => setForm((current) => ({ ...current, carbs: event.target.value }))}
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={isUpdating || disabled || !form.glucose || !form.insulin || !form.carbs}
        className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-cyan-300 px-4 text-sm font-semibold text-slate-950 shadow-glow transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-70"
      >
        <Send className="h-4 w-4" />
        {isUpdating ? "Updating" : "Update Twin"}
      </button>
    </form>
  );
}
