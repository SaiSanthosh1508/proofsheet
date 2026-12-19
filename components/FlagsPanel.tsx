"use client";

import { useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import type { Dataset, Flag } from "@/lib/types";

interface FlagsPanelProps {
  dataset: Dataset;
  onShowRows: (rows: number[], flagId: string) => void;
  activeFlagId: string | null;
}

export default function FlagsPanel({ dataset, onShowRows, activeFlagId }: FlagsPanelProps) {
  const [showAll, setShowAll] = useState(false);
  const material = dataset.flags.filter((f) => f.severity === "material");
  const info = dataset.flags.filter((f) => f.severity !== "material");
  const visibleInfo = showAll ? info : info.slice(0, 2);
  const hidden = info.length - visibleInfo.length;

  return (
    <div>
      <div className="mono mb-2.5 flex items-center justify-between px-0.5 text-[9.5px] uppercase tracking-[0.18em] text-faint">
        <span>Data profile</span>
        <span className="flex items-center gap-2">
          {material.length > 0 && <span className="text-amber">{material.length} material</span>}
          {info.length > 0 && <span>{info.length} info</span>}
        </span>
      </div>
      <div className="space-y-1">
        {dataset.flags.length === 0 && <p className="px-0.5 text-[12px] text-muted">No traps detected in this file.</p>}
        {material.map((flag) => (
          <FlagRow key={flag.id} flag={flag} active={activeFlagId === flag.id} onShowRows={onShowRows} />
        ))}
        {visibleInfo.map((flag) => (
          <FlagRow key={flag.id} flag={flag} active={activeFlagId === flag.id} onShowRows={onShowRows} />
        ))}
        {(hidden > 0 || showAll) && info.length > 2 && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="focus-ring mono mt-1 flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-[9.5px] uppercase tracking-[0.1em] text-muted transition-colors hover:bg-paper-2/50 hover:text-ink"
          >
            <span>{showAll ? "Show fewer flags" : `Show ${hidden} more flag${hidden === 1 ? "" : "s"}`}</span>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAll ? "rotate-180" : ""}`} />
          </button>
        )}
      </div>
    </div>
  );
}

function FlagRow({ flag, active, onShowRows }: { flag: Flag; active: boolean; onShowRows: (rows: number[], flagId: string) => void }) {
  const isMaterial = flag.severity === "material";
  if (flag.evidenceRows.length === 0) {
    return (
      <div className={`w-full rounded-r-xl border-l-2 px-3 py-2.5 ${isMaterial ? "border-amber/70 bg-amber-tint/60" : "border-transparent"}`}>
        <div className="flex items-start gap-2.5">
          <span className={`mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full ${isMaterial ? "bg-amber shadow-[0_0_8px_rgba(255,180,84,0.7)]" : "bg-line-2"}`} />
          <div className="min-w-0 flex-1">
            <div className={`text-[12.5px] font-semibold leading-snug ${isMaterial ? "text-amber" : "text-ink-2"}`}>{flag.title}</div>
            <div className="mt-0.5 text-[11px] leading-snug text-muted">{flag.detail}</div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <button
      onClick={() => onShowRows(flag.evidenceRows, flag.id)}
      className={`focus-ring group w-full rounded-r-xl border-l-2 px-3 py-2.5 text-left transition-all ${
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
            {Math.min(flag.evidenceRows.length, 200)} rows
            <ArrowUpRight className="h-3 w-3" />
          </div>
        </div>
      </div>
    </button>
  );
}
