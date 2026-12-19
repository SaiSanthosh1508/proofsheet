"use client";

import { AlertTriangle, ArrowRight, BadgeCheck, Check, ReceiptText, ShieldCheck } from "lucide-react";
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
    return (
      <button
        key={i}
        type="button"
        onClick={() => onFactClick(fact.id)}
        title={`${fact.label} — click for receipt`}
        className="mono mx-0.5 inline-flex cursor-pointer items-baseline rounded-md border border-green-line bg-green-tint px-1.5 py-[1px] text-[0.88em] font-semibold text-green transition-colors hover:bg-green hover:text-white"
      >
        {formatValue(fact.value, fact.format, currency)}
      </button>
    );
  });
}

function KpiTile({
  kpi,
  fact,
  currency,
  onFactClick,
}: {
  kpi: Kpi;
  fact?: Fact;
  currency: Currency;
  onFactClick: (id: number) => void;
}) {
  const clickable = Boolean(fact);
  const Wrapper = clickable ? "button" : "div";
  return (
    <Wrapper
      {...(clickable ? { type: "button" as const, onClick: () => onFactClick(fact!.id) } : {})}
      className={`group rounded-xl border border-line bg-paper/50 px-3.5 py-3 text-left transition-all ${
        clickable ? "cursor-pointer hover:border-green-line hover:bg-green-tint/40" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="text-[11.5px] leading-snug text-muted">{kpi.label}</div>
        {clickable && <ReceiptText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-faint transition-colors group-hover:text-green" />}
      </div>
      <div className="mono mt-1.5 text-[19px] font-semibold tracking-[-0.02em] text-ink">{formatValue(kpi.value, kpi.format, currency)}</div>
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

  return (
    <div className="space-y-3">
      {md && deduped && (
        <div className="animate-fade-up rounded-2xl border border-amber-line bg-amber-tint p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber" strokeWidth={2.2} />
              <div>
                <div className="text-[13.5px] font-semibold text-amber">Duplicates change this answer</div>
                <div className="mt-0.5 text-[12.5px] leading-relaxed text-ink-2">
                  {dataset.duplicateRowCount} exact duplicate row{dataset.duplicateRowCount === 1 ? "" : "s"} shift the headline by{" "}
                  <span className="mono font-semibold">
                    {md.delta >= 0 ? "+" : "−"}
                    {formatValue(Math.abs(md.delta), result.headline.format, currency)}
                  </span>{" "}
                  ({md.pct >= 0 ? "+" : "−"}
                  {Math.abs(md.pct).toFixed(1)}%) versus the de-duplicated file. A naive answer would include them silently.
                </div>
              </div>
            </div>
            <div className="inline-flex shrink-0 self-start rounded-xl border border-amber-line bg-card p-1 sm:self-center">
              <button
                type="button"
                onClick={() => onScenarioChange("recorded")}
                className={`rounded-lg px-2.5 py-1.5 text-left text-[11.5px] font-medium transition-colors ${
                  scenario === "recorded" ? "bg-ink text-paper" : "text-muted hover:text-ink"
                }`}
              >
                As recorded
                <span className="mono ml-1 text-[10px] opacity-70">{recordedRows.toLocaleString()}</span>
              </button>
              <button
                type="button"
                onClick={() => onScenarioChange("deduped")}
                className={`rounded-lg px-2.5 py-1.5 text-left text-[11.5px] font-medium transition-colors ${
                  scenario === "deduped" ? "bg-green text-white" : "text-muted hover:text-ink"
                }`}
              >
                De-duplicated
                <span className="mono ml-1 text-[10px] opacity-70">{dedupedRows.toLocaleString()}</span>
              </button>
            </div>
          </div>
          <div className="mt-2 text-[11.5px] text-muted">Same code, run on both versions of your file. Choose the basis you want to report.</div>
        </div>
      )}

      <article className="animate-fade-up overflow-hidden rounded-3xl border border-line bg-card shadow-card">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-faint">Answer</span>
            {scenario === "deduped" && (
              <span className="mono rounded-md bg-green-tint px-1.5 py-0.5 text-[10px] font-medium text-green">de-duplicated basis</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-green-line bg-green-tint px-2 py-0.5 text-[10.5px] font-medium text-green">
              <ShieldCheck className="h-3 w-3" /> Computed locally
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${
                narrative.grounded ? "border-line bg-paper text-muted" : "border-amber-line bg-amber-tint text-amber"
              }`}
              title={narrative.grounded ? "Narrative only uses placeholder references to computed facts; no typed digits." : "Narrative validator rejected the model output; showing a deterministic template instead."}
            >
              {narrative.grounded ? <BadgeCheck className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
              {narrative.grounded ? "Every figure computed" : "Template fallback"}
            </span>
          </div>
        </div>

        <div className="px-5 py-5 sm:px-6 sm:py-6">
          <p className="max-w-3xl text-[19px] leading-[1.6] tracking-[-0.01em] text-ink sm:text-[21px]">
            {renderNarrative(narrative.text, facts, currency, onFactClick)}
          </p>

          <div className="mt-6 rounded-2xl border border-green-line/70 bg-green-tint/40 px-5 py-4">
            <button
              type="button"
              onClick={() => onFactClick(0)}
              className="group flex w-full flex-col items-start gap-1 text-left sm:flex-row sm:items-end sm:justify-between"
            >
              <div>
                <div className="text-[12px] font-medium text-muted">{result.headline.label}</div>
                <div className={`mono mt-1 font-semibold tracking-[-0.03em] text-ink ${typeof result.headline.value === "string" ? "text-[24px] leading-snug" : "text-[34px] leading-none sm:text-[40px]"}`}>
                  {formatValue(result.headline.value, result.headline.format, currency)}
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-green opacity-80 transition-opacity group-hover:opacity-100">
                <ReceiptText className="h-3.5 w-3.5" /> View receipt
              </span>
            </button>
          </div>

          {result.kpis.length > 0 && (
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {result.kpis.map((k, i) => {
                const fact = facts.find((f) => f.id > 0 && f.label === k.label && f.value === k.value);
                return <KpiTile key={i} kpi={k} fact={fact} currency={currency} onFactClick={onFactClick} />;
              })}
            </div>
          )}

          {result.chart && (
            <div className="mt-6">
              <div className="mb-2 flex items-baseline justify-between">
                <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-ink-2">{result.chart.title || "Breakdown"}</h3>
                <span className="mono text-[10.5px] text-faint">
                  {result.chart.x_label}
                  {result.chart.y_label ? ` · ${result.chart.y_label}` : ""}
                </span>
              </div>
              <ResultChart chart={result.chart} currency={currency} />
            </div>
          )}

          {result.table && (
            <div className="mt-6">
              <h3 className="mb-2 text-[13px] font-semibold tracking-[-0.01em] text-ink-2">Supporting table</h3>
              <ResultTable table={result.table} currency={currency} />
            </div>
          )}

          {result.assumptions.length > 0 && (
            <div className="mt-5 rounded-xl border border-line bg-paper/50 px-4 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-faint">Method notes</div>
              <ul className="mt-1.5 space-y-1">
                {result.assumptions.slice(0, 3).map((a, i) => (
                  <li key={i} className="flex items-start gap-2 text-[12.5px] leading-relaxed text-muted">
                    <Check className="mt-0.5 h-3 w-3 shrink-0 text-green" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-paper/40 px-5 py-3 text-[12px] text-muted sm:px-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="mono">{active.sourceRows.length} source rows traced</span>
            <span className="mono">{result.assumptions.length} assumption{result.assumptions.length === 1 ? "" : "s"}</span>
            <span className="mono">{answer.codeAttempts} code run{answer.codeAttempts === 1 ? "" : "s"}</span>
          </div>
          <button type="button" onClick={onOpenAudit} className="inline-flex items-center gap-1 font-medium text-ink-2 transition-colors hover:text-green">
            Audit trail <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </article>
    </div>
  );
}
