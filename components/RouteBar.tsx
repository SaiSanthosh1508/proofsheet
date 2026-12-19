"use client";

import { ArrowUpRight } from "lucide-react";
import { formatCost, formatModelName, formatMs } from "@/lib/format";
import type { Answer } from "@/lib/types";

interface RouteBarProps {
  answer: Answer;
  onOpenAudit: () => void;
}

export default function RouteBar({ answer, onOpenAudit }: RouteBarProps) {
  const totalCost = answer.steps.reduce((a, s) => a + s.costUsd, 0);
  const models = [...new Set(answer.steps.map((s) => s.model))];
  return (
    <div className="animate-fade-up rounded-2xl border border-line bg-card/80 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-faint">Nexus Auto route</span>
          <span className="text-[12px] font-medium text-ink-2">
            {answer.steps.length} call{answer.steps.length === 1 ? "" : "s"} · {models.length} open model{models.length === 1 ? "" : "s"}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="mono text-[11.5px] text-muted">
            {formatMs(answer.totalMs)} end-to-end · {formatCost(totalCost)}
          </span>
          <button type="button" onClick={onOpenAudit} className="inline-flex items-center gap-1 text-[11.5px] font-medium text-ink-2 transition-colors hover:text-green">
            Details <ArrowUpRight className="h-3 w-3" />
          </button>
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {answer.steps.map((s, i) => (
          <span key={i} className="mono inline-flex items-center gap-1.5 gap-2 rounded-lg border border-line bg-paper/60 px-2 py-1 text-[10.5px] text-ink-2">
            <span className="text-faint">
              {s.step}
              {s.attempt > 1 ? ` #${s.attempt}` : ""}
            </span>
            {formatModelName(s.model)}
            <span className="text-faint">{formatMs(s.latencyMs)}</span>
          </span>
        ))}
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-muted">
        Each pipeline step is a separate call with model <span className="mono">auto</span>, so Nexus routes per step. Served model is read from the response header.
      </p>
    </div>
  );
}
