import { AlertCircle, CheckCircle2, CircleDotDashed, Clock3 } from "lucide-react";
import type { AgentActivity } from "../types";

type ActivityFeedProps = {
  events: AgentActivity[];
};

export function ActivityFeed({ events }: ActivityFeedProps) {
  return (
    <article className="glass-panel animate-slide-up rounded-lg p-5">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-white">Agent Activity Feed</h2>
        <p className="mt-1 text-sm text-slate-400">LangGraph orchestration timeline.</p>
      </div>

      <div className="space-y-4">
        {events.map((item, index) => {
          const Icon =
            item.state === "active"
              ? CircleDotDashed
              : item.state === "error"
                ? AlertCircle
                : item.state === "waiting"
                  ? Clock3
                  : CheckCircle2;
          return (
            <div key={item.agent} className="relative flex gap-4">
              {index < events.length - 1 ? (
                <span className="absolute left-[15px] top-8 h-[calc(100%+8px)] w-px bg-cyan-200/12" />
              ) : null}
              <div className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-cyan-200/15 bg-slate-950/65">
                <Icon
                  className={`h-4 w-4 ${
                    item.state === "active"
                      ? "animate-pulse text-cyan-200"
                      : item.state === "error"
                        ? "text-rose-300"
                        : item.state === "waiting"
                          ? "text-slate-500"
                          : "text-emerald-300"
                  }`}
                />
              </div>
              <div className="min-w-0 flex-1 rounded-lg border border-white/8 bg-slate-950/25 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-slate-100">{item.agent}</p>
                  <span className="text-xs text-slate-500">{item.time}</span>
                </div>
                <p className="mt-1 text-sm text-slate-400">{item.event}</p>
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}
