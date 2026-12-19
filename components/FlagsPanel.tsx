"use client";

import { ArrowUpRight } from "lucide-react";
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
    <div>
      <div className="mono mb-2.5 flex items-center justify-between px-0.5 text-[9.5px] uppercase tracking-[0.18em] text-faint">
        <span>Data profile</span>
        <span className="flex items-center gap-2">
          {material > 0 && <span className="text-amber">{material} material</span>}
          {info > 0 && <span>{info} info</span>}
        </span>
      </div>
      <div className="space-y-1">
        {dataset.flags.length === 0 && <p className="px-0.5 text-[12px] text-muted">No traps detected in this file.</p>}
        {dataset.flags.map((flag) => {
          const active = activeFlagId === flag.id;
          const isMaterial = flag.severity === "material";
          return (
            <button
              key={flag.id}
              onClick={() => onShowRows(flag.evidenceRows, flag.id)}
              className={`focus-ring group w-full rounded-r-xl border-l-2 px-3 py-2.5 text-left text-left transition-all ${
                isMaterial
                  ? active
                    ? "border-amber bg-amber-tint"
                    : "border-amber/70 bg-amber-tint/60 hover:border-amber hover:bg-amber-tint"
                  : active
                    ? "border-line-2 bg-paper-2"
                    : "border-transparent hover:border-line-2 hover:bg-paper-2/50"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <span className={`mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full ${isMaterial ? "bg-amber shadow-[0_0_8px_rgba(255,180,84,0.7)]" : "bg-line-2"}`} />
                <div className="min-w-0 flex-1">
                  <div className={`text-[12.5px] font-semibold leading-snug ${isMaterial ? "text-amber" : "text-ink-2"}`}>{flag.title}</div>
                  <div className="mt-0.5 text-[11px] leading-snug text-muted">{flag.detail}</div>
                  <div className="mono mt-1.5 inline-flex items-center gap-1 text-[9.5px] uppercase tracking-[0.08em] text-faint transition-colors group-hover:text-green">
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
