import { Cpu, Droplet, HeartPulse } from "lucide-react";
import type { TwinState } from "../types";

type DigitalTwinStateCardProps = {
  state: TwinState | null;
};

export function DigitalTwinStateCard({ state }: DigitalTwinStateCardProps) {
  const glucose = state?.glucose ?? 0;
  const progress = Math.min(100, Math.max(0, Math.round((glucose / 220) * 100)));
  const circumference = 2 * Math.PI * 44;

  return (
    <article className="glass-panel animate-slide-up rounded-lg p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Digital Twin State</h2>
          <p className="mt-1 text-sm text-slate-400">Synthetic patient physiology snapshot.</p>
        </div>
        <Cpu className="h-5 w-5 text-cyan-200" />
      </div>

      <div className="mt-7 grid place-items-center">
        <div className="relative h-36 w-36">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="44" fill="none" stroke="rgba(148,163,184,0.14)" strokeWidth="10" />
            <circle
              cx="60"
              cy="60"
              r="44"
              fill="none"
              stroke="url(#progress)"
              strokeLinecap="round"
              strokeWidth="10"
              strokeDasharray={circumference}
              strokeDashoffset={circumference - (progress / 100) * circumference}
            />
            <defs>
              <linearGradient id="progress" x1="0" x2="1" y1="0" y2="1">
                <stop offset="0%" stopColor="#67e8f9" />
                <stop offset="100%" stopColor="#2563eb" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="text-3xl font-semibold text-white">{state ? Math.round(state.glucose) : "--"}</p>
              <p className="text-xs text-slate-400">mg/dL</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-7 grid gap-3 sm:grid-cols-3 lg:grid-cols-1 2xl:grid-cols-3">
        <StatePill icon={Droplet} label="Glucose" value={state ? `${Math.round(state.glucose)} mg/dL` : "--"} />
        <StatePill
          icon={HeartPulse}
          label="Sensitivity"
          value={state ? `${Math.round(state.insulinSensitivity)}%` : "--"}
        />
        <StatePill icon={Cpu} label="Risk State" value={state?.riskState ?? "--"} />
      </div>
    </article>
  );
}

type StatePillProps = {
  icon: typeof Droplet;
  label: string;
  value: string;
};

function StatePill({ icon: Icon, label, value }: StatePillProps) {
  return (
    <div className="rounded-lg border border-white/8 bg-slate-950/30 p-3">
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Icon className="h-4 w-4 text-cyan-200" />
        {label}
      </div>
      <p className="mt-2 text-sm font-semibold text-slate-100">{value}</p>
    </div>
  );
}
