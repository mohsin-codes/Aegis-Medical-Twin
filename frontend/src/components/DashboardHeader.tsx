import { BrainCircuit, Boxes, Network, ShieldCheck } from "lucide-react";
import type { BackendStatus } from "../types";

type DashboardHeaderProps = {
  onOpenArchitecture: () => void;
  backendStatus: BackendStatus;
};

export function DashboardHeader({ onOpenArchitecture, backendStatus }: DashboardHeaderProps) {
  const backendStatusLabel =
    backendStatus === "checking" ? "Checking" : backendStatus === "online" ? "Online" : "Offline";
  const statuses = [
    {
      label: `Backend ${backendStatusLabel}`,
      icon: ShieldCheck,
      tone: backendStatus === "online" ? "online" : backendStatus === "offline" ? "offline" : "checking",
    },
    { label: "MCP Active", icon: Network, tone: "online" },
    { label: "A2A Ready", icon: Boxes, tone: "online" },
  ];

  return (
    <header className="glass-panel animate-slide-up rounded-lg p-5">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <div className="grid h-13 w-13 shrink-0 place-items-center rounded-lg border border-cyan-300/20 bg-cyan-300/10 shadow-glow">
            <BrainCircuit className="h-7 w-7 text-cyan-200" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-normal text-white sm:text-3xl">
              Medical Digital Twin Agent
            </h1>
            <p className="mt-1 text-sm text-slate-400 sm:text-base">AI-powered patient simulation platform</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {statuses.map(({ label, icon: Icon, tone }) => (
            <span
              key={label}
              className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium ${
                tone === "offline"
                  ? "border-rose-300/20 bg-rose-300/10 text-rose-200"
                  : tone === "checking"
                    ? "border-amber-300/20 bg-amber-300/10 text-amber-100"
                    : "border-emerald-300/15 bg-emerald-300/8 text-emerald-200"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </span>
          ))}
          <button
            type="button"
            onClick={onOpenArchitecture}
            className="h-9 rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-4 text-sm font-medium text-cyan-100 transition hover:border-cyan-200/45 hover:bg-cyan-300/18"
          >
            Architecture
          </button>
        </div>
      </div>
    </header>
  );
}
