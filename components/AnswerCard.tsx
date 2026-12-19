"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowRight, BadgeCheck, ChevronDown, ReceiptText, ShieldCheck } from "lucide-react";
import { formatValue } from "@/lib/format";
import type { Answer, Currency, Dataset, Fact, Kpi } from "@/lib/types";
import ResultChart from "./ResultChart";
import ResultTable from "./ResultTable";

interface AnswerCardProps {
  answer: Answer;
  dataset: Dataset;
  scenario: "recorded" | "deduped";
  onScenarioChange: (scenario: "recorded" | "deduped") => void;
  currency: Currency;
  onFactClick: (factId: number) => void;
  onOpenAudit: () => void;
}

export function renderNarrative(text: string, facts: Fact[], currency: Currency, onFactClick: (factId: number) => void) {
  const byId = new Map(facts.map((f) => [f.id, f]));
  const parts = text.split(/(\[\[\d+\]\])/g);
  return parts.map((part, i) => {
    const m = /^\[\[(\d+)\]\]$/.exec(part);
    if (!m) return <span key={i}>{part}</span>;
    const fact = byId.get(Number(m[1]));
    if (!fact) return <span key={i}>{part}</span>;
    const solid = fact.id === 0;
    return (
      <button
        key={i}
        type="button"
        onClick={() => onFactClick(fact.id)}
        title={`${fact.label} — click for receipt`}
        className={`mono focus-ring mx-0.5 inline-flex cursor-pointer items-baseline whitespace-nowrap rounded-md px-1.5 py-[1px] align-baseline text-[0.84em] font-semibold transition-all ${
          solid
            ? "bg-green text-[#0b0e06] hover:bg-green-2"
            : "border border-green-line bg-green/10 text-green hover:border-green hover:bg-green hover:text-[#0b0e06]"
        }`}
      >
        {formatValue(fact.value, fact.format, currency)}
      </button>
    );
  });
}

/** Smoothly counts between numeric values (e.g. when toggling the duplicate scenario). */
function useAnimatedNumber(target: number | string): number | string {
  const [display, setDisplay] = useState<number | string>(target);
  const prevRef = useRef<number | string>(target);
  useEffect(() => {
    const from = prevRef.current;
    prevRef.current = target;
    if (typeof target !== "number" || typeof from !== "number" || from === target) {
      setDisplay(target);
      return;
    }
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const duration = 520;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (target - from) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return display;
}

function KpiCell({ kpi, fact, currency, onFactClick }: { kpi: Kpi; fact?: Fact; currency: Currency; onFactClick: (id: number) => void }) {
  const clickable = Boolean(fact);
  const Wrapper = clickable ? "button" : "div";
  const negative = typeof kpi.value === "number" && kpi.value < 0;
  return (
    <Wrapper
      {...(clickable ? { type: "button" as const, onClick: () => onFactClick(fact!.id) } : {})}
      className={`group block border-l border-line pl-4 text-left first:border-l-0 first:pl-0 ${clickable ? "focus-ring cursor-pointer" : ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="mono text-[9.5px] uppercase tracking-[0.12em] text-faint">{kpi.label}</div>
        {clickable && <ReceiptText className="h-3 w-3 shrink-0 text-faint opacity-0 transition-opacity group-hover:opacity-100" />}
      </div>
      <div className={`mono mt-1.5 text-[20px] font-medium tracking-[-0.03em] sm:text-[22px] ${negative ? "text-red" : "text-ink"} ${clickable ? "transition-colors group-hover:text-green" : ""}`}>
        {formatValue(kpi.value, kpi.format, currency)}
      </div>
    </Wrapper>
  );
}

export default function AnswerCard({ answer, dataset, scenario, onScenarioChange, currency, onFactClick, onOpenAudit }: AnswerCardProps) {
  const active = scenario === "deduped" && answer.scenarios.deduped ? answer.scenarios.deduped : answer.scenarios.recorded;
  const { result, facts, narrative } = active;
  const md = answer.materialDifference;
  const deduped = answer.scenarios.deduped;
  const recordedRows = dataset.rows.length;
  const dedupedRows = dataset.dedupedRows.length;
  const heroDisplay = useAnimatedNumber(result.headline.value);

  return (
    <div className="space-y-4">
      {md && deduped && (
        <div className="animate-fade-up rounded-2xl border border-amber-line border-l-[3px] border-l-amber bg-[linear-gradient(90deg,rgba(255,180,84,0.13),rgba(255,180,84,0.04)_55%,rgba(255,180,84,0.02))] p-4 sm:px-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <div className="mono flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.16em] text-amber">
                <AlertTriangle className="h-3.5 w-3.5" strokeWidth={2.4} /> Ledger discrepancy · {dataset.duplicateRowCount} exact duplicate row{dataset.duplicateRowCount === 1 ? "" : "s"}
              </div>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="mono whitespace-nowrap text-[27px] font-semibold tracking-[-0.03em] text-amber sm:text-[30px]">
                  {md.delta >= 0 ? "+" : "−"}
                  {formatValue(Math.abs(md.delta), result.headline.format, currency)}
                </span>
                <span className="text-[12.5px] leading-snug text-ink-2/90">
                  <span className="mono font-medium text-amber">
                    {md.pct >= 0 ? "+" : "−"}
                    {Math.abs(md.pct).toFixed(1)}%
                  </span>{" "}
                  versus the de-duplicated file. A naive answer includes them silently.
                </span>
              </div>
              <div className="mt-1.5 text-[11px] text-muted">Same code, run on both versions of your file — choose the basis you want to report.</div>
            </div>
            <div className="flex shrink-0 self-start rounded-xl border border-amber-line bg-paper/60 p-1 lg:self-center">
              <button
                type="button"
                onClick={() => onScenarioChange("recorded")}
                className={`focus-ring rounded-lg px-3 py-2 text-left text-[11.5px] font-medium transition-colors ${
                  scenario === "recorded" ? "bg-paperink text-[#14120d] shadow-sm" : "text-muted hover:text-ink"
                }`}
              >
                As recorded <span className="mono ml-1 text-[10px] opacity-65">{recordedRows.toLocaleString()}</span>
              </button>
              <button
                type="button"
                onClick={() => onScenarioChange("deduped")}
                className={`focus-ring rounded-lg px-3 py-2 text-left text-[11.5px] font-medium transition-colors ${
                  scenario === "deduped" ? "bg-mint text-[#04150e]" : "text-mint/80 hover:text-mint"
                }`}
              >
                De-duplicated <span className="mono ml-1 text-[10px] opacity-70">{dedupedRows.toLocaleString()}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <article className="animate-fade-up scroll-mt-24 rounded-2xl border border-line bg-gradient-to-b from-raised/80 to-card px-5 py-5 sm:px-7 sm:py-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mono text-[10px] font-medium uppercase tracking-[0.18em] text-muted">Answer</span>
          <span
            className={`mono inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9.5px] font-medium uppercase tracking-[0.08em] ${
              narrative.grounded ? "border-mint-line bg-mint/10 text-mint" : "border-amber-line bg-amber-tint text-amber"
            }`}
            title={
              narrative.grounded
                ? "Narrative only uses placeholder references to computed facts; no typed digits."
                : "Narrative validator rejected the model output; showing a deterministic template instead."
            }
          >
            {narrative.grounded ? <BadgeCheck className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
            {narrative.grounded ? "Every figure computed" : "Template fallback"}
          </span>
          <span className="mono inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[9.5px] font-medium uppercase tracking-[0.08em] text-muted">
            <ShieldCheck className="h-3 w-3 text-mint" /> Local sandbox · file never uploaded
          </span>
          {scenario === "deduped" && (
            <span className="mono inline-flex items-center rounded-full border border-mint-line bg-mint/10 px-2.5 py-1 text-[9.5px] font-medium uppercase tracking-[0.08em] text-mint">
              De-duplicated basis
            </span>
          )}
        </div>

        <p className="mt-3.5 max-w-[1050px] text-[19px] font-light leading-[1.58] tracking-[-0.005em] text-[#e6e3da] sm:text-[21px]">
          {renderNarrative(narrative.text, facts, currency, onFactClick)}
        </p>

        <div className="mt-6 flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
          <button type="button" onClick={() => onFactClick(0)} className="group focus-ring min-w-0 text-left">
            <div className="mono text-[10px] uppercase tracking-[0.16em] text-muted">{result.headline.label}</div>
            <div
              className={`text-gradient-hero mono mt-2.5 font-semibold tracking-[-0.05em] ${
                typeof result.headline.value === "string" ? "text-[24px] leading-snug sm:text-[30px]" : "text-[42px] leading-[0.95] sm:text-[62px] lg:text-[76px]"
              }`}
            >
              {formatValue(heroDisplay, result.headline.format, currency)}
            </div>
          </button>
          <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
            <button
              type="button"
              onClick={() => onFactClick(0)}
              className="focus-ring inline-flex h-9 items-center gap-2 rounded-xl border border-line-2 bg-card px-3.5 text-[12px] font-medium text-ink transition-colors hover:border-green/60"
            >
              <ReceiptText className="h-3.5 w-3.5 text-green" /> View receipt <span className="mono text-green">→</span>
            </button>
            <div className="mono text-[9.5px] uppercase tracking-[0.1em] text-faint">
              {active.sourceRows.length >= 400 ? "400+" : active.sourceRows.length} source rows traced · {result.assumptions.length} assumption{result.assumptions.length === 1 ? "" : "s"} · {answer.codeAttempts} code run{answer.codeAttempts === 1 ? "" : "s"}
            </div>
          </div>
        </div>

        {result.kpis.length > 0 && (
          <div className="grid grid-cols-2 gap-y-5 border-b border-line py-5 lg:grid-cols-4 [&>*:nth-child(2n+1)]:border-l-0 [&>*:nth-child(2n+1)]:pl-0 lg:[&>*:nth-child(2n+1)]:border-l lg:[&>*:nth-child(2n+1)]:pl-4 lg:[&>*:first-child]:border-l-0 lg:[&>*:first-child]:pl-0">
            {result.kpis.map((k, i) => {
              const fact = facts.find((f) => f.id > 0 && f.label === k.label && f.value === k.value);
              return <KpiCell key={i} kpi={k} fact={fact} currency={currency} onFactClick={onFactClick} />;
            })}
          </div>
        )}

        {(result.chart || result.table) && (
          <div className={`mt-6 grid gap-8 ${result.chart && result.table ? "xl:grid-cols-[1.3fr_1fr]" : ""}`}>
            {result.chart && (
              <div className="min-w-0">
                <div className="mb-3 flex items-baseline justify-between gap-3 border-b border-line pb-2.5">
                  <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-ink">{result.chart.title || "Breakdown"}</h3>
                  <span className="mono text-[9.5px] uppercase tracking-[0.1em] text-faint">
                    {result.chart.x_label}
                    {result.chart.y_label ? ` · ${result.chart.y_label}` : ""}
                  </span>
                </div>
                <ResultChart chart={result.chart} currency={currency} />
              </div>
            )}
            {result.table && (
              <div className="min-w-0">
                <div className="mb-3 flex items-baseline justify-between gap-3 border-b border-line pb-2.5">
                  <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-ink">Supporting lines</h3>
                  <span className="mono text-[9.5px] uppercase tracking-[0.1em] text-faint">Receipts</span>
                </div>
                <ResultTable table={result.table} currency={currency} />
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          {result.assumptions.length > 0 ? (
            <details className="group max-w-2xl">
              <summary className="mono flex cursor-pointer list-none items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-muted transition-colors hover:text-ink [&::-webkit-details-marker]:hidden">
                <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" /> Method notes ({result.assumptions.length})
              </summary>
              <ul className="mt-2.5 space-y-1.5">
                {result.assumptions.map((a, i) => (
                  <li key={i} className="flex items-start gap-2 text-[12px] leading-relaxed text-muted">
                    <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-green" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </details>
          ) : (
            <span />
          )}
          <button type="button" onClick={onOpenAudit} className="focus-ring mono inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted transition-colors hover:text-green">
            Audit trail <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </article>
    </div>
  );
}
