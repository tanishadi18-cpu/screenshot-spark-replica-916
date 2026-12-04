import { Check, CircleDashed, Loader2, Minus, X } from "lucide-react";

import { AGENTS, type AgentKey, type AgentState } from "@/lib/pipeline";
import { cn } from "@/lib/utils";

const STATE_LABEL: Record<AgentState, string> = {
  waiting: "Waiting",
  running: "Working",
  done: "Done",
  skipped: "Not needed",
  failed: "Stopped",
};

export function AgentProgress({ states }: { states: Record<AgentKey, AgentState> }) {
  return (
    <ol className="space-y-2.5" aria-label="Agent progress">
      {AGENTS.map((agent, i) => {
        const state = states[agent.key];
        return (
          <li
            key={agent.key}
            className={cn(
              "relative overflow-hidden rounded-xl border border-border bg-background/40 p-3.5 transition-colors",
              state === "running" && "border-primary/60 bg-primary/10",
              state === "done" && "border-success/30",
              state === "failed" && "border-critical/50 bg-critical/5",
            )}
          >
            {state === "running" ? (
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-sweep bg-linear-to-r from-transparent via-primary/15 to-transparent" />
            ) : null}
            <div className="relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-full border border-border font-mono text-xs",
                  state === "running" && "animate-beacon border-primary text-primary-glow",
                  state === "done" && "border-success/50 text-success",
                  state === "failed" && "border-critical/60 text-critical",
                )}
              >
                {state === "running" ? <Loader2 className="size-4 animate-spin" /> : state === "done" ? <Check className="size-4" /> : state === "failed" ? <X className="size-4" /> : state === "skipped" ? <Minus className="size-4" /> : i + 1}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{agent.name}</p>
                <p className="text-xs text-muted-foreground">{agent.task}</p>
              </div>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                {state === "waiting" ? <CircleDashed className="size-3" /> : null}
                {STATE_LABEL[state]}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export const INITIAL_AGENT_STATES: Record<AgentKey, AgentState> = {
  research: "waiting",
  mapping: "waiting",
  conflict: "waiting",
  solution: "waiting",
  validation: "waiting",
};
