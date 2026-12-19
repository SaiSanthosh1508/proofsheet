"use client";

import { useEffect, useState } from "react";
import { Check, Copy, FileCode, ReceiptText, ShieldCheck, X } from "lucide-react";
import { formatValue, rowNumberLabel } from "@/lib/format";
import type { AnalysisResult, Currency, Dataset, Fact } from "@/lib/types";

interface ReceiptsDrawerProps {
  fact: Fact | null;
  result: AnalysisResult | null;
  dataset: Dataset;
  code: string;
  currency: Currency;
  scenario: "recorded" | "deduped";
  onClose: () => void;
}

function CodeBlock({ code, maxHeight = "18rem" }: { code: string; maxHeight?: string }) {
  const [copied, setCopied] = useState(false);
  const lines = code.split("\n");
  return (
    <div className="relative overflow-hidden rounded-xl border border-line bg-[#1B1A15]">
      <button
        type="button"
        onClick={() => {
          navigator.clipboard?.writeText(code).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          });
        }}
        className="absolute right-2 top-2 z-10 inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[10.5px] font-medium text-white/80 transition-colors hover:bg-white/20"
      >
        {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} {copied ? "Copied" : "Copy"}
      </button>
      <div className="thin-scroll overflow-auto py-3 pr-3 text-[#EDE9DD]" style={{ maxHeight }}>
        {lines.map((line, i) => (
          <div key={i} className="code-block flex">
            <span className="code-line-number">{i + 1}</span>
            <span className="whitespace-pre">{line || " "}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export { CodeBlock };

export default function ReceiptsDrawer({ fact, result, dataset, code, currency, scenario, onClose }: ReceiptsDrawerProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!fact || !result) return null;
  const sourceRows = result.source_rows ?? [];
  const previewCols = dataset.columns.slice(0, 9);
  const previewRows = sourceRows.slice(0, 80);

  return (
    <div className="fixed inset-0 z-40">
      <div className="animate-fade-in absolute inset-0 bg-ink/25 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="animate-slide-in absolute right-0 top-0 flex h-full w-full max-w-[600px] flex-col border-l border-line bg-card shadow-float">
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <div className="mono flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.16em] text-faint">
              <ReceiptText className="h-3.5 w-3.5" /> Receipt
            </div>
            <div className="mono mt-1.5 truncate text-[30px] font-semibold tracking-[-0.03em] text-ink">
              {formatValue(fact.value, fact.format, currency)}
            </div>
            <div className="mt-0.5 text-[13px] leading-snug text-muted">{fact.label}</div>
          </div>
          <button type="button" onClick={onClose} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line text-muted transition-colors hover:bg-paper hover:text-ink" aria-label="Close receipt">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="thin-scroll flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-faint">Source rows</h3>
              <span className="mono text-[11px] text-muted">
                {sourceRows.length} row{sourceRows.length === 1 ? "" : "s"} traced · {scenario === "deduped" ? "de-duplicated file" : "as recorded"}
              </span>
            </div>
            {sourceRows.length === 0 ? (
              <p className="rounded-xl border border-line bg-paper/60 px-3.5 py-3 text-[12.5px] text-muted">
                This figure did not trace individual rows (for example, a whole-file aggregate with no filter). The code below shows exactly what was computed.
              </p>
            ) : (
              <>
                <div className="thin-scroll overflow-x-auto rounded-xl border border-line">
                  <table className="w-full border-collapse text-[12px]">
                    <thead className="bg-paper-2/95">
                      <tr>
                        <th className="whitespace-nowrap border-b border-line px-2.5 py-2 text-left text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">Row</th>
                        {previewCols.map((c) => (
                          <th key={c} className="whitespace-nowrap border-b border-line px-2.5 py-2 text-left text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((idx) => {
                        const row = dataset.rows[idx];
                        if (!row) return null;
                        return (
                          <tr key={idx} className="border-b border-line/60 bg-green-tint/30 last:border-b-0">
                            <td className="mono whitespace-nowrap px-2.5 py-1.5 text-[11px] text-green">{rowNumberLabel(idx)}</td>
                            {previewCols.map((c) => (
                              <td key={c} className="max-w-[190px] truncate whitespace-nowrap px-2.5 py-1.5 text-ink-2" title={String(row[c] ?? "")}>
                                {String(row[c] ?? "") || <span className="text-faint">—</span>}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <p className="mt-1.5 text-[11px] text-muted">
                  Showing {previewRows.length} of {sourceRows.length} traced rows{dataset.columns.length > previewCols.length ? ` · first ${previewCols.length} of ${dataset.columns.length} columns` : ""}. Row numbers match spreadsheet rows (header = row 1).
                </p>
              </>
            )}
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.1em] text-faint">
                <FileCode className="h-3.5 w-3.5" /> Code that computed it
              </h3>
              <span className="mono text-[11px] text-muted">pandas · browser sandbox</span>
            </div>
            <CodeBlock code={code} />
          </section>

          {result.assumptions.length > 0 && (
            <section>
              <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-faint">Assumptions</h3>
              <ul className="space-y-1.5">
                {result.assumptions.map((a, i) => (
                  <li key={i} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-ink-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {result.notes && (
            <section>
              <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-faint">Notes</h3>
              <p className="text-[12.5px] leading-relaxed text-ink-2">{result.notes}</p>
            </section>
          )}
        </div>

        <footer className="flex items-center gap-2 border-t border-line bg-paper/50 px-5 py-3 text-[11.5px] text-muted">
          <ShieldCheck className="h-4 w-4 text-green" />
          Computed in this browser on {scenario === "deduped" ? dataset.dedupedRows.length.toLocaleString() : dataset.rows.length.toLocaleString()} rows. Nothing in this receipt was typed by a language model.
        </footer>
      </aside>
    </div>
  );
}
