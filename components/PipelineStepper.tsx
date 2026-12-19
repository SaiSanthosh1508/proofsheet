"use client";

import { AlertTriangle, Check, ChevronRight, Loader2 } from "lucide-react";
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
  code: "Write code",
  execute: "Run in browser",
  repair: "Repair",
  scenario: "Check duplicates",
  narrate: "Ground answer",
};

export default function PipelineStepper({ asking, events, answer }: PipelineStepperProps) {
  const hasRepair = events.some((e) => e.step === "repair") || (answer?.steps.some((s) => s.step === "repair") ?? false);
  const hasScenario = events.some((e) => e.step === "scenario") || Boolean(answer?.scenarios.deduped) || Boolean(answer?.materialDifference);

  const stages: StageKey[] = ["plan", "code", "execute"];
  if (hasRepair) stages.push("repair");
  if (hasScenario) stages.push("scenario");
  stages.push("narrate");

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-line bg-card/80 px-3 py-2.5">
      <StepChip label="Profile" state="done" />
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
            : state === "running"
              ? last?.detail ?? "working…"
              : state === "warn"
                ? "retried"
                : "";
        return (
          <div key={stage} className="flex items-center gap-1.5">
            <ChevronRight className="h-3 w-3 text-line-2" />
            <StepChip label={STAGE_LABEL[stage]} state={state} detail={detail} />
          </div>
        );
      })}
    </div>
  );
}

function StepChip({
  label,
  state,
  detail,
}: {
  label: string;
  state: "pending" | "running" | "done" | "warn" | "error";
  detail?: string;
}) {
  const icon =
    state === "done" ? (
      <Check className="h-3 w-3 text-green" strokeWidth={3} />
    ) : state === "running" ? (
      <Loader2 className="h-3 w-3 animate-spin text-amber" strokeWidth={2.5} />
    ) : state === "warn" ? (
      <AlertTriangle className="h-3 w-3 text-amber" />
    ) : state === "error" ? (
      <AlertTriangle className="h-3 w-3 text-red" />
    ) : (
      <span className="h-1.5 w-1.5 rounded-full bg-line-2" />
    );
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11.5px] font-medium ${
        state === "pending"
          ? "text-faint"
          : state === "running"
            ? "bg-amber-tint text-amber"
            : state === "error"
              ? "bg-red-tint text-red"
              : state === "warn"
                ? "bg-amber-tint text-amber"
                : "text-ink-2"
      }`}
    >
      {icon}
      <span>{label}</span>
      {detail && <span className="mono hidden text-[10.5px] font-normal text-faint sm:inline">{detail}</span>}
    </span>
  );
}
