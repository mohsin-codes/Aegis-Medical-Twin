import { X } from "lucide-react";

type ArchitectureModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

const nodes = ["UI", "FastAPI", "LangGraph", "Agents", "Memory + MCP + A2A"];

export function ArchitectureModal({ isOpen, onClose }: ArchitectureModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/72 px-4 py-8 backdrop-blur-md">
      <div className="glass-panel w-full max-w-4xl animate-slide-up rounded-lg p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-white">Agent Architecture</h2>
            <p className="mt-1 text-sm text-slate-400">Runtime path for the Medical Digital Twin Agent.</p>
          </div>
          <button
            type="button"
            aria-label="Close architecture modal"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-slate-950/40 text-slate-300 transition hover:border-cyan-200/30 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-5">
          {nodes.map((node, index) => (
            <div key={node} className="relative">
              <div className="grid min-h-24 place-items-center rounded-lg border border-cyan-200/15 bg-cyan-300/8 p-4 text-center font-semibold text-cyan-50 shadow-glow">
                {node}
              </div>
              {index < nodes.length - 1 ? (
                <div className="hidden md:block">
                  <span className="absolute left-[calc(100%+2px)] top-1/2 h-px w-[calc(1rem-4px)] bg-cyan-200/35" />
                  <span className="absolute -right-4 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 border-r border-t border-cyan-200/60" />
                </div>
              ) : null}
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-lg border border-white/8 bg-slate-950/35 p-4 text-sm leading-6 text-slate-300">
          Requests enter the dashboard UI, flow through FastAPI, route across LangGraph agents, and resolve through
          persistent memory, MCP tools, and A2A coordination.
        </div>
      </div>
    </div>
  );
}
