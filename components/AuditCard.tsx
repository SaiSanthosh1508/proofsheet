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
  verified: { label: "Verified", badge: "border-mint-line bg-mint/10 text-mint", icon: CheckCircle2, border: "border-l-mint" },
  wrong: { label: "Wrong", badge: "border-red-line bg-red-tint text-red", icon: XCircle, border: "border-l-red" },
  unsupported: { label: "Unsupported", badge: "border-amber-line bg-amber-tint text-amber", icon: HelpCircle, border: "border-l-amber" },
};

export default function AuditCard({ audit, currency, onReceiptClick }: AuditCardProps) {
  const { claims, counts } = audit;
  const allGood = counts.wrong === 0 && counts.unsupported === 0;
  const flagged = claims.filter((c) => c.verdict !== "verified");
  const worst = claims.filter((c) => c.verdict === "wrong").sort((a, b) => Math.abs(b.delta ?? 0) - Math.abs(a.delta ?? 0))[0];

  return (
    <div className="animate-fade-up space-y-4">
      <article className="overflow-hidden rounded-2xl border border-line bg-gradient-to-b from-raised/80 to-card">
        <div className="border-b border-line px-5 py-5 sm:px-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="mono text-[10px] font-medium uppercase tracking-[0.18em] text-muted">Audit verdict</div>
              <h2 className={`mt-2 text-[26px] font-semibold leading-tight tracking-[-0.035em] sm:text-[32px] ${allGood ? "text-mint" : "text-ink"}`}>
                {allGood ? (
                  <>All {claims.length} claims check out.</>
                ) : (
                  <>
                    <span className="text-red">{counts.wrong + counts.unsupported}</span> of {claims.length} claims don&apos;t hold up.
                  </>
                )}
              </h2>
            </div>
            <div className="flex shrink-0 gap-2">
              <CountPill label="Verified" value={counts.verified} tone="mint" />
              <CountPill label="Wrong" value={counts.wrong} tone="red" />
              <CountPill label="Unsupported" value={counts.unsupported} tone="amber" />
            </div>
          </div>

          {worst ? (
            <div className="mt-4 rounded-xl border border-red-line border-l-[3px] border-l-red bg-red-tint/60 px-4 py-3">
              <div className="mono text-[9.5px] uppercase tracking-[0.16em] text-red">Biggest miss</div>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <span className="mono text-[13px] text-faint line-through">{worst.claimedFormatted}</span>
                <span className="text-faint">→</span>
                <span className="mono text-[19px] font-semibold tracking-[-0.03em] text-mint sm:text-[22px]">{worst.computedFormatted}</span>
                {worst.delta !== null && (
                  <span className="mono text-[12px] font-semibold text-red">
                    {worst.delta >= 0 ? "+" : "−"}
                    {formatValue(Math.abs(worst.delta), worst.format, currency)}
                    {worst.pct !== null ? ` (${worst.delta >= 0 ? "+" : "−"}${Math.abs(worst.pct).toFixed(2)}%)` : ""}
                  </span>
                )}
              </div>
              {worst.dedupedComputed !== null && (
                <div className="mono mt-1 text-[11px] text-mint/85">On the de-duplicated file: {formatValue(worst.dedupedComputed, worst.format, currency)}</div>
              )}
            </div>
          ) : (
            <p className="mt-3 text-[13.5px] leading-relaxed text-ink-2/85">{audit.verdictText}</p>
          )}
        </div>

        <div className="px-5 py-5 sm:px-7">
          {flagged.length > 0 && (
            <div className="mb-5">
              <div className="mono mb-2 text-[9.5px] uppercase tracking-[0.18em] text-faint">Needs your attention</div>
              <div className="space-y-2">
                {flagged.map((c) => (
                  <ClaimRow key={c.id} c={c} currency={currency} onReceipt={onReceiptClick} />
                ))}
              </div>
            </div>
          )}

          <details className="group" open={flagged.length === 0}>
            <summary className="mono flex cursor-pointer list-none items-center justify-between rounded-lg py-1 text-[9.5px] uppercase tracking-[0.18em] text-faint transition-colors hover:text-ink [&::-webkit-details-marker]:hidden">
              <span>{flagged.length > 0 ? `All ${claims.length} claims` : "Claims in the answer"}</span>
              <span className="flex items-center gap-1">
                {counts.verified} verified
                <span className="transition-transform group-open:rotate-180">▾</span>
              </span>
            </summary>
            <div className="mt-2 space-y-2">
              {claims.map((c) => (
                <ClaimRow key={c.id} c={c} currency={currency} onReceipt={onReceiptClick} />
              ))}
            </div>
          </details>

          {allGood ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-mint-line border-l-[3px] border-l-mint bg-mint/5 px-4 py-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-mint" strokeWidth={2.2} />
              <p className="text-[12.5px] leading-relaxed text-ink-2">Every number in this answer matches the file. Still open a receipt before you report it.</p>
            </div>
          ) : (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-line border-l-[3px] border-l-amber bg-amber-tint px-4 py-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber" strokeWidth={2.2} />
              <p className="text-[12.5px] leading-relaxed text-ink-2">
                <span className="font-semibold text-amber">Don&apos;t forward this answer.</span> Switch to <span className="font-medium text-ink">Ask the file</span> for figures that are computed, traced and grounded.
              </p>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}

function ClaimRow({ c, currency, onReceipt }: { c: AuditedClaim; currency: Currency; onReceipt: (c: AuditedClaim) => void }) {
  const style = VERDICT_STYLE[c.verdict];
  const Icon = style.icon;
  return (
    <div className={`rounded-xl border border-line border-l-[3px] ${style.border} bg-paper/40 px-3.5 py-3`}>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className={`mono mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.08em] ${style.badge}`}>
            <Icon className="h-3 w-3" /> {style.label}
          </span>
          <div className="min-w-0">
            <div className="text-[13.5px] leading-snug text-ink">“{c.text}”</div>
            {c.explanation && <div className="mt-1 text-[12px] leading-relaxed text-muted">{c.explanation}</div>}
          </div>
        </div>
        <div className="flex shrink-0 items-start gap-4 sm:flex-col sm:items-end sm:gap-1">
          {c.verdict === "verified" ? (
            <div className="mono text-right text-[12px] text-mint">{c.computedFormatted}</div>
          ) : (
            <>
              <div className="mono text-right text-[12px]">
                <span className="text-faint">said </span>
                <span className={c.verdict === "wrong" ? "text-red line-through decoration-red/60" : "text-ink-2"}>{c.claimedFormatted}</span>
              </div>
              {c.computed !== null && (
                <div className="mono text-right text-[12px]">
                  <span className="text-faint">file </span>
                  <span className="font-semibold text-mint">{c.computedFormatted}</span>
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
                <div className="mono text-right text-[10.5px] text-mint/85">de-duplicated {formatValue(c.dedupedComputed, c.format, currency)}</div>
              )}
            </>
          )}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end border-t border-line/60 pt-2">
        <button
          type="button"
          onClick={() => onReceipt(c)}
          className="focus-ring mono inline-flex items-center gap-1.5 rounded-lg border border-line-2 bg-card px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.06em] text-ink-2 transition-colors hover:border-green/60 hover:text-green"
        >
          <ReceiptText className="h-3 w-3" /> Receipt · {c.sourceRows.length} rows
        </button>
      </div>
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
