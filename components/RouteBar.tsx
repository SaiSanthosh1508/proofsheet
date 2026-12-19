"use client";

import { ArrowUpRight } from "lucide-react";
import { formatCost, formatModelName, formatMs } from "@/lib/format";
import type { StepLog } from "@/lib/types";

interface RouteBarProps {
  steps: StepLog[];
  totalMs: number;
  onOpenAudit: () => void;
}

export default function RouteBar({ steps, totalMs, onOpenAudit }: RouteBarProps) {
  const totalCost = steps.reduce((a, s) => a + s.costUsd, 0);
  const modelCounts = new Map<string, number>();
  for (const s of steps) modelCounts.set(s.model, (modelCounts.get(s.model) ?? 0) + 1);

  return (
    <div className="animate-fade-up flex flex-col gap-2 border-t border-line pt-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="mono flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] uppercase tracking-[0.08em] text-faint">
        <span>Nexus Auto route</span>
        <span className="text-line-2">·</span>
        <span>
          {steps.length} calls · {modelCounts.size} open model{modelCounts.size === 1 ? "" : "s"}
        </span>
        <span className="text-line-2">·</span>
        <span className="normal-case tracking-normal text-ink-2/80">
          {[...modelCounts.entries()].map(([m, c]) => `${formatModelName(m)} ×${c}`).join(" · ")}
        </span>
        <span className="text-line-2">·</span>
        <span>
          {formatMs(totalMs)} · {formatCost(totalCost)}
        </span>
      </div>
      <button
        type="button"
        onClick={onOpenAudit}
        className="focus-ring mono inline-flex shrink-0 items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.1em] text-muted transition-colors hover:text-green"
      >
        Every step a separate <span className="text-ink-2">auto</span> call <ArrowUpRight className="h-3 w-3" />
      </button>
    </div>
  );
}
