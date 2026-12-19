"use client";

import { AlertTriangle, Check, Loader2 } from "lucide-react";
import { formatModelName, formatMs } from "@/lib/format";
import type { Answer, PipelineProgress } from "@/lib/types";

interface PipelineStepperProps {
  asking: boolean;
  events: PipelineProgress[];
  answer: Answer | null;
}

type StageKey = "plan" | "code" | "execute" | "repair" | "scenario" | "narrate";

const STAGE_LABEL: Record<StageKey, string> = {
  plan: "Plan",
  code: "Code",
  execute: "Run",
  repair: "Repair",
  scenario: "Duplicates",
  narrate: "Ground",
};

export default function PipelineStepper({ asking, events, answer }: PipelineStepperProps) {
  const hasRepair = events.some((e) => e.step === "repair") || (answer?.steps.some((s) => s.step === "repair") ?? false);
  const hasScenario = events.some((e) => e.step === "scenario") || Boolean(answer?.scenarios.deduped) || Boolean(answer?.materialDifference);

  const stages: StageKey[] = ["plan", "code", "execute"];
  if (hasRepair) stages.push("repair");
  if (hasScenario) stages.push("scenario");
  stages.push("narrate");

  const totalCost = answer ? answer.steps.reduce((a, s) => a + s.costUsd, 0) : 0;

  return (
    <div className="no-scrollbar flex items-center gap-0 overflow-x-auto pb-1 pt-1">
      <StepNode label="Profile" state="done" />
      {stages.map((stage) => {
        const evs = events.filter((e) => e.step === stage);
        const last = evs[evs.length - 1];
        const logs = (answer?.steps ?? []).filter((s) => s.step === stage);
        let state: "pending" | "running" | "done" | "warn" | "error" = "pending";
        if (last) {
          if (last.status === "start") state = "running";
          else if (last.status === "ok") state = "done";
          else if (last.status === "retry") state = asking ? "running" : "warn";
          else state = "error";
        }
        if (answer && !last) {
          if (stage === "execute" || stage === "scenario") state = "done";
          else if (logs.length > 0) state = "done";
        }
        if (answer && stage === "repair" && logs.length > 0) state = logs[logs.length - 1].ok ? "done" : "warn";
        const log = last?.log ?? logs[logs.length - 1];
        const detail =
          state === "done" && log
            ? `${formatModelName(log.model)} · ${formatMs(log.latencyMs)}`
            : stage === "execute" && state === "done"
              ? "pandas · local"
              : stage === "scenario" && state === "done"
                ? "same code · 2 files"
                : state === "running"
                  ? "working…"
                  : state === "warn"
                    ? "retried"
                    : "";
        return (
          <div key={stage} className="flex shrink-0 items-center">
            <Connector />
            <StepNode label={STAGE_LABEL[stage]} state={state} detail={detail} />
          </div>
        );
      })}
      {answer && (
        <div className="mono ml-auto hidden shrink-0 pl-5 text-[10px] uppercase tracking-[0.08em] text-faint md:block">
          Total <span className="text-green">{formatMs(answer.totalMs)}</span> · ${totalCost.toFixed(5)}
        </div>
      )}
    </div>
  );
}

function Connector() {
  return (
    <span className="relative mx-2 h-px w-6 shrink-0 bg-line-2 sm:w-9">
      <span className="absolute -right-px -top-[2.5px] h-[5px] w-[5px] rotate-45 border-r border-t border-line-2" />
    </span>
  );
}

function StepNode({ label, state, detail }: { label: string; state: "pending" | "running" | "done" | "warn" | "error"; detail?: string }) {
  const icon =
    state === "done" ? (
      <span className="grid h-[15px] w-[15px] place-items-center rounded-full border border-mint-line bg-mint/10 text-mint">
        <Check className="h-2.5 w-2.5" strokeWidth={3.2} />
      </span>
    ) : state === "running" ? (
      <span className="grid h-[15px] w-[15px] place-items-center rounded-full border border-amber-line bg-amber-tint text-amber">
        <Loader2 className="h-2.5 w-2.5 animate-spin" strokeWidth={2.6} />
      </span>
    ) : state === "warn" ? (
      <span className="grid h-[15px] w-[15px] place-items-center rounded-full border border-amber-line bg-amber-tint text-amber">
        <AlertTriangle className="h-2.5 w-2.5" />
      </span>
    ) : state === "error" ? (
      <span className="grid h-[15px] w-[15px] place-items-center rounded-full border border-red-line bg-red-tint text-red">
        <AlertTriangle className="h-2.5 w-2.5" />
      </span>
    ) : (
      <span className="h-[15px] w-[15px] rounded-full border border-line-2" />
    );
  return (
    <span className="mono inline-flex items-center gap-2 whitespace-nowrap text-[10px] uppercase tracking-[0.06em]">
      {icon}
      <span className={state === "pending" ? "text-faint" : state === "running" || state === "warn" ? "text-amber" : state === "error" ? "text-red" : "text-muted"}>{label}</span>
      {detail && <span className="text-[10px] normal-case tracking-normal text-ink-2/80">{detail}</span>}
    </span>
  );
}
