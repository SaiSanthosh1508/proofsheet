"use client";

import { useEffect, useState } from "react";
import { Check, Copy, FileCode, ShieldCheck, X } from "lucide-react";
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
    <div className="relative overflow-hidden rounded-xl border border-line bg-[#0b0e12]">
      <button
        type="button"
        onClick={() => {
          navigator.clipboard?.writeText(code).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          });
        }}
        className="mono absolute right-2 top-2 z-10 inline-flex items-center gap-1 rounded-lg border border-line-2 bg-paper-2/80 px-2 py-1 text-[10px] uppercase tracking-[0.06em] text-ink-2 transition-colors hover:border-green/50 hover:text-green"
      >
        {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} {copied ? "Copied" : "Copy"}
      </button>
      <div className="thin-scroll overflow-auto py-3 pr-3 text-[#ece6d8]" style={{ maxHeight }}>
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
      <div className="animate-fade-in absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="animate-slide-in absolute right-0 top-0 flex h-full w-full max-w-[620px] flex-col px-3 py-3 sm:px-4 sm:py-4">
        <div className="receipt-paper flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl shadow-float">
          <div className="receipt-edge shrink-0" />
          <header className="flex shrink-0 items-start justify-between gap-4 border-b border-dashed border-[#cfc5b1] px-5 pb-4 pt-1 sm:px-7">
            <div className="min-w-0">
              <div className="mono flex items-center gap-2 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#7a1d1d]">
                <span className="grid h-4 w-4 place-items-center rounded-[4px] bg-[#14120d] text-[9px] font-bold text-[#c8f560]">✓</span>
                ProofSheet · Receipt
              </div>
              <div className="mono mt-2.5 truncate text-[32px] font-semibold tracking-[-0.04em] text-[#14120d] sm:text-[36px]">
                {formatValue(fact.value, fact.format, currency)}
              </div>
              <div className="mt-1 text-[13px] leading-snug text-[#5b5444]">{fact.label}</div>
              <div className="mono mt-2 inline-flex items-center gap-1.5 rounded-md border border-[#cfc5b1] bg-[#efe8d8] px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.1em] text-[#5b5444]">
                Basis: {scenario === "deduped" ? `de-duplicated file · ${dataset.dedupedRows.length.toLocaleString()} rows` : `as recorded · ${dataset.rows.length.toLocaleString()} rows`}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="focus-ring grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#cfc5b1] text-[#5b5444] transition-colors hover:bg-[#ece5d5] hover:text-[#14120d]"
              aria-label="Close receipt"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="thin-scroll min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-7">
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7a1d1d]">Source rows</h3>
                <span className="mono text-[10px] uppercase tracking-[0.06em] text-[#6d6555]">
                  {sourceRows.length} row{sourceRows.length === 1 ? "" : "s"} traced
                </span>
              </div>
              {sourceRows.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#cfc5b1] px-3.5 py-3 text-[12.5px] text-[#5b5444]">
                  This figure did not trace individual rows (for example, a whole-file aggregate with no filter). The code below shows exactly what was computed.
                </p>
              ) : (
                <>
                  <div className="thin-scroll overflow-x-auto rounded-xl border border-[#d8cfbd] bg-[#fbf8f1]">
                    <table className="w-full border-collapse text-[11.5px]">
                      <thead className="bg-[#ece5d5]">
                        <tr>
                          <th className="mono whitespace-nowrap border-b border-[#d8cfbd] px-2.5 py-2 text-left text-[9px] font-semibold uppercase tracking-[0.08em] text-[#6d6555]">Row</th>
                          {previewCols.map((c) => (
                            <th key={c} className="mono whitespace-nowrap border-b border-[#d8cfbd] px-2.5 py-2 text-left text-[9px] font-semibold uppercase tracking-[0.08em] text-[#6d6555]">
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
                            <tr key={idx} className="border-b border-[#e6dfcf] bg-[#eef5ea]/60 last:border-b-0">
                              <td className="mono whitespace-nowrap px-2.5 py-1.5 text-[10.5px] font-semibold text-[#0d5c44]">{rowNumberLabel(idx)}</td>
                              {previewCols.map((c) => (
                                <td key={c} className="max-w-[190px] truncate whitespace-nowrap px-2.5 py-1.5 text-[#2a261d]" title={String(row[c] ?? "")}>
                                  {String(row[c] ?? "") || <span className="text-[#a39a86]">—</span>}
                                </td>
                              ))}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <p className="mt-1.5 text-[10.5px] text-[#6d6555]">
                    Showing {previewRows.length} of {sourceRows.length} traced rows{dataset.columns.length > previewCols.length ? ` · first ${previewCols.length} of ${dataset.columns.length} columns` : ""}. Row numbers match spreadsheet rows (header = row 1).
                  </p>
                </>
              )}
            </section>

            <section>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="mono flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7a1d1d]">
                  <FileCode className="h-3.5 w-3.5" /> Code that computed it
                </h3>
                <span className="mono text-[10px] uppercase tracking-[0.06em] text-[#6d6555]">pandas · browser sandbox</span>
              </div>
              <CodeBlock code={code} />
            </section>

            {result.assumptions.length > 0 && (
              <section>
                <h3 className="mono mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7a1d1d]">Assumptions</h3>
                <ul className="space-y-1.5">
                  {result.assumptions.map((a, i) => (
                    <li key={i} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-[#2a261d]">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0d5c44]" strokeWidth={2.6} />
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {result.notes && (
              <section>
                <h3 className="mono mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7a1d1d]">Notes</h3>
                <p className="text-[12.5px] leading-relaxed text-[#2a261d]">{result.notes}</p>
              </section>
            )}

            <div className="flex items-center justify-between gap-4 border-t border-dashed border-[#cfc5b1] pt-4">
              <p className="max-w-[340px] text-[11px] leading-relaxed text-[#5b5444]">
                Computed in this browser on {scenario === "deduped" ? dataset.dedupedRows.length.toLocaleString() : dataset.rows.length.toLocaleString()} rows. Nothing in this receipt was typed by a language model.
              </p>
              <span className="receipt-stamp mono shrink-0 rounded-sm px-2 py-1 text-[8.5px] font-bold">
                COMPUTED LOCALLY
                <br />
                <span className="block text-center text-[7.5px] font-semibold">· VERIFIED ·</span>
              </span>
            </div>
          </div>
          <div className="receipt-edge-bottom shrink-0" />
        </div>
      </aside>
    </div>
  );
}
