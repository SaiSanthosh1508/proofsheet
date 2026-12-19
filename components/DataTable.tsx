"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { rowNumberLabel } from "@/lib/format";
import type { Dataset } from "@/lib/types";

interface DataTableProps {
  dataset: Dataset;
  highlightRows: number[];
  activeFlagId: string | null;
  onClearHighlight: () => void;
}

const MAX_ROWS = 150;

export default function DataTable({ dataset, highlightRows, activeFlagId, onClearHighlight }: DataTableProps) {
  const [query, setQuery] = useState("");
  const [onlyHighlighted, setOnlyHighlighted] = useState(false);
  const highlightSet = useMemo(() => new Set(highlightRows), [highlightRows]);
  const numericCols = useMemo(() => new Set(dataset.profile.filter((p) => p.type === "number").map((p) => p.name)), [dataset.profile]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dataset.rows.filter((row) => {
      if (onlyHighlighted && !highlightSet.has(row.__row)) return false;
      if (!q) return true;
      return dataset.columns.some((c) => String(row[c] ?? "").toLowerCase().includes(q));
    });
  }, [dataset, query, onlyHighlighted, highlightSet]);

  const shown = filtered.slice(0, MAX_ROWS);
  const activeFlag = activeFlagId ? dataset.flags.find((f) => f.id === activeFlagId) : null;

  return (
    <div className="animate-fade-up space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search any column…"
              className="w-full rounded-xl border border-line bg-card py-2 pl-8 pr-3 text-[12.5px] text-ink outline-none transition-colors placeholder:text-faint focus:border-green/55"
            />
          </div>
          {highlightRows.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setOnlyHighlighted((v) => !v)}
                className={`rounded-xl border px-3 py-2 text-[12px] font-medium transition-colors ${
                  onlyHighlighted ? "border-amber-line bg-amber-tint text-amber" : "border-line bg-card text-ink-2 hover:border-line-2"
                }`}
              >
                Highlighted only · {highlightRows.length}
              </button>
              <button type="button" onClick={onClearHighlight} className="inline-flex items-center gap-1 rounded-xl border border-line bg-card px-2.5 py-2 text-[12px] text-muted hover:text-ink">
                <X className="h-3 w-3" /> Clear
              </button>
            </>
          )}
        </div>
        <div className="mono text-[10px] uppercase tracking-[0.06em] text-faint">
          {filtered.length.toLocaleString()} of {dataset.rows.length.toLocaleString()} rows · first {Math.min(MAX_ROWS, filtered.length)}
        </div>
      </div>

      {activeFlag && (
        <div className="rounded-xl border border-amber-line border-l-[3px] border-l-amber bg-amber-tint px-3.5 py-2.5 text-[12.5px] text-ink-2">
          <span className="font-semibold text-amber">{activeFlag.title}:</span> {activeFlag.detail}
        </div>
      )}

      <div className="thin-scroll max-h-[68vh] overflow-auto rounded-2xl border border-line bg-card">
        <table className="w-full border-collapse text-[12px]">
          <thead className="sticky top-0 z-10 bg-paper-2/95 backdrop-blur">
            <tr>
              <th className="mono whitespace-nowrap border-b border-line px-3 py-2.5 text-left text-[9.5px] font-medium uppercase tracking-[0.1em] text-faint">Row</th>
              {dataset.columns.map((c) => (
                <th key={c} className={`mono whitespace-nowrap border-b border-line px-3 py-2.5 text-[9.5px] font-medium uppercase tracking-[0.1em] text-faint ${numericCols.has(c) ? "text-right" : "text-left"}`}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => {
              const hot = highlightSet.has(row.__row);
              return (
                <tr key={row.__row} className={`border-b border-line/70 last:border-b-0 ${hot ? "bg-[rgba(255,180,84,0.16)] hover:bg-[rgba(255,180,84,0.22)]" : "hover:bg-paper-2/40"}`}>
                  <td className={`mono whitespace-nowrap px-3 py-2 text-[10.5px] ${hot ? "border-l-2 border-amber font-semibold text-amber" : "text-faint"}`}>{rowNumberLabel(row.__row)}</td>
                  {dataset.columns.map((c) => {
                    const v = String(row[c] ?? "");
                    return (
                      <td key={c} className={`max-w-[260px] truncate whitespace-nowrap px-3 py-2 ${numericCols.has(c) ? "mono text-right text-ink" : "text-ink-2"}`} title={v}>
                        {v || <span className="text-faint">—</span>}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {shown.length === 0 && (
              <tr>
                <td colSpan={dataset.columns.length + 1} className="px-4 py-10 text-center text-[13px] text-muted">
                  No rows match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
