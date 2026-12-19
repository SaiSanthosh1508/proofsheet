"use client";

import { AlertTriangle, ArrowUpRight, Info } from "lucide-react";
import type { Dataset } from "@/lib/types";

interface FlagsPanelProps {
  dataset: Dataset;
  onShowRows: (rows: number[], flagId: string) => void;
  activeFlagId: string | null;
}

export default function FlagsPanel({ dataset, onShowRows, activeFlagId }: FlagsPanelProps) {
  const material = dataset.flags.filter((f) => f.severity === "material").length;
  const info = dataset.flags.length - material;
  return (
    <div className="rounded-2xl border border-line bg-card p-4 shadow-card">
      <div className="flex items-center justify-between">
        <h3 className="text-[13px] font-semibold tracking-[-0.01em]">Data profile</h3>
        <div className="flex items-center gap-1.5 text-[10.5px]">
          {material > 0 && <span className="mono rounded-md bg-amber-tint px-1.5 py-0.5 font-medium text-amber">{material} material</span>}
          {info > 0 && <span className="mono rounded-md bg-paper-2 px-1.5 py-0.5 text-muted">{info} info</span>}
        </div>
      </div>
      <p className="mt-1 text-[12px] leading-snug text-muted">
        Checked locally before any model runs. {dataset.flags.length === 0 ? "No traps detected." : "Click a flag to see the rows."}
      </p>
      <div className="mt-3 space-y-2">
        {dataset.flags.map((flag) => {
          const active = activeFlagId === flag.id;
          const isMaterial = flag.severity === "material";
          return (
            <button
              key={flag.id}
              onClick={() => onShowRows(flag.evidenceRows, flag.id)}
              className={`group w-full rounded-xl border p-3 text-left transition-all ${
                active
                  ? isMaterial
                    ? "border-amber-line bg-amber-tint"
                    : "border-line-2 bg-paper-2"
                  : isMaterial
                    ? "border-amber-line/70 bg-amber-tint/50 hover:border-amber-line hover:bg-amber-tint"
                    : "border-line bg-paper/40 hover:border-line-2 hover:bg-paper"
              }`}
            >
              <div className="flex items-start gap-2">
                {isMaterial ? (
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" strokeWidth={2.2} />
                ) : (
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" strokeWidth={2.2} />
                )}
                <div className="min-w-0 flex-1">
                  <div className={`text-[12.5px] font-semibold leading-snug ${isMaterial ? "text-amber" : "text-ink-2"}`}>{flag.title}</div>
                  <div className="mt-0.5 text-[11.5px] leading-snug text-muted">{flag.detail}</div>
                  <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-ink-2 opacity-70 transition-opacity group-hover:opacity-100">
                    View {Math.min(flag.evidenceRows.length, 200)} row{flag.evidenceRows.length === 1 ? "" : "s"}
                    <ArrowUpRight className="h-3 w-3" />
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
