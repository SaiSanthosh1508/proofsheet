"use client";

import { AlertTriangle, BadgeCheck, CheckCircle2, HelpCircle, ReceiptText, XCircle } from "lucide-react";
import { formatValue } from "@/lib/format";
import type { AuditResult, AuditedClaim, Currency, Fact } from "@/lib/types";

interface AuditCardProps {
  audit: AuditResult;
  currency: Currency;
  onReceiptClick: (claim: AuditedClaim) => void;
}

const VERDICT_STYLE: Record<AuditedClaim["verdict"], { label: string; badge: string; icon: typeof CheckCircle2; border: string }> = {
  verified: {
    label: "Verified",
    badge: "border-mint-line bg-mint/10 text-mint",
    icon: CheckCircle2,
    border: "border-l-mint",
  },
  wrong: {
    label: "Wrong",
    badge: "border-red-line bg-red-tint text-red",
    icon: XCircle,
    border: "border-l-red",
  },
  unsupported: {
    label: "Unsupported",
    badge: "border-amber-line bg-amber-tint text-amber",
    icon: HelpCircle,
    border: "border-l-amber",
  },
};

export default function AuditCard({ audit, currency, onReceiptClick }: AuditCardProps) {
  const { claims, counts } = audit;
  const allGood = counts.wrong === 0 && counts.unsupported === 0;

  return (
    <div className="animate-fade-up space-y-4">
      <article className="overflow-hidden rounded-2xl border border-line bg-gradient-to-b from-raised/80 to-card">
        <div className="border-b border-line px-5 py-4 sm:px-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mono text-[10px] font-medium uppercase tracking-[0.18em] text-muted">Audit verdict</span>
            <span className="mono inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[9.5px] font-medium uppercase tracking-[0.08em] text-muted">
              <BadgeCheck className="h-3 w-3 text-mint" /> Every claim recomputed locally
            </span>
          </div>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h2 className={`text-[24px] font-semibold leading-tight tracking-[-0.03em] sm:text-[28px] ${allGood ? "text-mint" : "text-ink"}`}>
                {allGood ? (
                  <>
                    All {claims.length} claim{claims.length === 1 ? "" : "s"} check{claims.length === 1 ? "s" : ""} out.
                  </>
                ) : (
                  <>
                    <span className="text-red">{counts.wrong + counts.unsupported}</span> of {claims.length} claim{claims.length === 1 ? "" : "s"} don&apos;t hold up.
                  </>
                )}
              </h2>
              <p className="mt-2 max-w-3xl text-[14px] leading-relaxed leading-relaxed text-ink-2/85">{audit.verdictText}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <CountPill label="Verified" value={counts.verified} tone="mint" />
              <CountPill label="Wrong" value={counts.wrong} tone="red" />
              <CountPill label="Unsupported" value={counts.unsupported} tone="amber" />
            </div>
          </div>
        </div>

        <div className="px-5 py-5 sm:px-7">
          <div className="mono mb-3 text-[9.5px] uppercase tracking-[0.18em] text-faint">Claims in the answer</div>
          <div className="space-y-2">
            {claims.map((c) => {
              const style = VERDICT_STYLE[c.verdict];
              const Icon = style.icon;
              return (
                <div key={c.id} className={`rounded-xl border border-line border-l-[3px] ${style.border} bg-paper/40 px-4 py-3`}>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className={`mono mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.08em] ${style.badge}`}>
                        <Icon className="h-3 w-3" /> {style.label}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13.5px] leading-snug text-ink">“{c.text}”</div>
                        <div className="mt-1 text-[12px] leading-relaxed text-muted">{c.explanation}</div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-end sm:gap-1.5">
                      <div className="mono text-right text-[12px]">
                        <span className="text-faint">claimed </span>
                        <span className={c.verdict === "wrong" ? "text-red line-through decoration-red/60" : "text-ink-2"}>{c.claimedFormatted}</span>
                      </div>
                      {c.computed !== null && (
                        <div className="mono text-right text-[12px]">
                          <span className="text-faint">file says </span>
                          <span className={c.verdict === "wrong" ? "font-semibold text-mint" : "font-semibold text-ink"}>{c.computedFormatted}</span>
                        </div>
                      )}
                      {c.verdict === "wrong" && c.delta !== null && (
                        <div className="mono text-right text-[11px] font-semibold text-red">
                          {c.delta >= 0 ? "+" : "−"}
                          {formatValue(Math.abs(c.delta), c.format, currency)}
                          {c.pct !== null ? ` (${c.delta >= 0 ? "+" : "−"}${Math.abs(c.pct).toFixed(2)}%)` : ""}
                        </div>
                      )}
                      {c.verdict === "wrong" && c.dedupedComputed !== null && (
                        <div className="mono text-right text-[10.5px] text-mint/90">de-duplicated: {formatValue(c.dedupedComputed, c.format, currency)}</div>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 border-t border-line/70 pt-2">
                    <span className="mono text-[10px] uppercase tracking-[0.06em] text-faint">{c.sourceRows.length} source rows traced</span>
                    <button
                      type="button"
                      onClick={() => onReceiptClick(c)}
                      className="focus-ring mono inline-flex items-center gap-1.5 rounded-lg border border-line-2 bg-card px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.06em] text-ink-2 transition-colors hover:border-green/60 hover:text-green"
                    >
                      <ReceiptText className="h-3 w-3" /> Receipt
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {counts.wrong > 0 || counts.unsupported > 0 ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-line border-l-[3px] border-l-amber bg-amber-tint px-4 py-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber" strokeWidth={2.2} />
              <p className="text-[12.5px] leading-relaxed text-ink-2">
                <span className="font-semibold text-amber">Do not forward this answer.</span> Switch to <span className="font-medium text-ink">Ask the file</span> to get the same figures computed, traced to source rows and grounded — with the duplicate scenario quantified.
              </p>
            </div>
          ) : (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-mint-line border-l-[3px] border-l-mint bg-mint/5 px-4 py-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-mint" strokeWidth={2.2} />
              <p className="text-[12.5px] leading-relaxed text-ink-2">Every number in this answer matches the file. Still click a receipt if you plan to report it.</p>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}

function CountPill({ label, value, tone }: { label: string; value: number; tone: "mint" | "red" | "amber" }) {
  const color = tone === "mint" ? "text-mint" : tone === "red" ? "text-red" : "text-amber";
  const ring = tone === "mint" ? "border-mint-line" : tone === "red" ? "border-red-line" : "border-amber-line";
  return (
    <div className={`rounded-xl border ${ring} bg-paper/50 px-3 py-2 text-center`}>
      <div className={`mono text-[20px] font-semibold leading-none tracking-[-0.03em] ${color}`}>{value}</div>
      <div className="mono mt-1 text-[9px] uppercase tracking-[0.1em] text-faint">{label}</div>
    </div>
  );
}

/** Build a receipt fact/result for a claim so the existing paper ReceiptsDrawer can show its source rows and code. */
export function claimToReceipt(c: AuditedClaim): { fact: Fact; result: import("@/lib/types").AnalysisResult } {
  const value = c.computed ?? c.claimed;
  const fact: Fact = {
    id: c.id,
    label: c.verdict === "unsupported" ? `Unsupported claim: ${c.text}` : `${c.text} — computed from the file`,
    value,
    format: c.format,
    formatted: c.computedFormatted,
  };
  return {
    fact,
    result: {
      headline: { label: fact.label, value, format: c.format },
      kpis: [],
      source_rows: c.sourceRows,
      assumptions: [c.explanation || "Recomputed from the dataset with pandas in the browser sandbox."],
    },
  };
}
