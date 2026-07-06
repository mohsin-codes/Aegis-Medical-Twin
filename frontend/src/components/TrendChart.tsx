import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ChartPoint } from "../types";

type TrendChartProps = {
  data: ChartPoint[];
};

export function TrendChart({ data }: TrendChartProps) {
  return (
    <article className="glass-panel animate-slide-up min-h-[350px] rounded-lg p-5">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Glucose Trend</h2>
          <p className="mt-1 text-sm text-slate-400">Observed and simulated response curve.</p>
        </div>
        <div className="flex gap-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-cyan-300" />
            Observed
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-blue-400" />
            Predicted
          </span>
        </div>
      </div>
      <div className="h-64">
        {data.length === 0 ? (
          <div className="grid h-full place-items-center rounded-lg border border-cyan-200/10 bg-slate-950/25 text-sm text-slate-500">
            Waiting for backend state data
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ left: -18, right: 8, top: 12, bottom: 0 }}>
            <defs>
              <linearGradient id="glucoseFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.38} />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(148,163,184,0.08)" vertical={false} />
            <XAxis dataKey="time" tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip
              cursor={{ stroke: "rgba(103,232,249,0.22)" }}
              contentStyle={{
                background: "rgba(2, 6, 23, 0.92)",
                border: "1px solid rgba(125, 211, 252, 0.18)",
                borderRadius: 8,
                color: "#e2e8f0",
              }}
            />
            <Area
              type="monotone"
              dataKey="glucose"
              stroke="#22d3ee"
              strokeWidth={3}
              fill="url(#glucoseFill)"
              activeDot={{ r: 5, fill: "#67e8f9" }}
            />
            <Area type="monotone" dataKey="predicted" stroke="#60a5fa" strokeWidth={2} fill="transparent" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </article>
  );
}
