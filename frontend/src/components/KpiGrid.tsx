import { Activity, Gauge, LineChart, UsersRound } from "lucide-react";
import type { TwinState } from "../types";

type KpiGridProps = {
  metrics: {
    currentGlucose: number | null;
    riskLevel: TwinState["riskState"] | null;
    glucoseTrend: number | null;
    activeAgents: number;
  };
};

export function KpiGrid({ metrics }: KpiGridProps) {
  const cards = [
    {
      label: "Current Glucose",
      value: metrics.currentGlucose === null ? "--" : `${Math.round(metrics.currentGlucose)} mg/dL`,
      detail: "Live twin telemetry",
      icon: Gauge,
    },
    {
      label: "Risk Level",
      value: metrics.riskLevel ?? "--",
      detail: metrics.riskLevel === "High" ? "Intervention watch" : "Within care protocol",
      icon: Activity,
    },
    {
      label: "Glucose Trend",
      value:
        metrics.glucoseTrend === null
          ? "--"
          : `${metrics.glucoseTrend > 0 ? "+" : ""}${metrics.glucoseTrend} mg/dL`,
      detail: "Since last event",
      icon: LineChart,
    },
    {
      label: "Active Agents",
      value: String(metrics.activeAgents),
      detail: "Coordinated workflow",
      icon: UsersRound,
    },
  ];

  return (
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, detail, icon: Icon }, index) => (
        <article
          key={label}
          className="glass-panel animate-slide-up rounded-lg p-4 transition duration-300 hover:-translate-y-1 hover:border-cyan-200/30"
          style={{ animationDelay: `${index * 70}ms` }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">{label}</p>
              <p className="mt-3 text-2xl font-semibold text-white">{value}</p>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-cyan-300/10 text-cyan-200">
              <Icon className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-sm text-slate-400">{detail}</p>
        </article>
      ))}
    </section>
  );
}
