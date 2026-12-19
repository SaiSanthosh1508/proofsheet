"use client";

import { Download, Route } from "lucide-react";
import { formatCost, formatModelName, formatMs } from "@/lib/format";
import { buildReportMarkdown } from "@/lib/report";
import type { Answer, AuditResult, Currency, Dataset } from "@/lib/types";
import { CodeBlock } from "./ReceiptsDrawer";

const AUDIT_STEP_LABEL: Record<string, string> = {
  claims: "Extract claims",
  check: "Write verification code",
  repair: "Repair",
  verdict: "Stamp verdict",
};

/** Compact audit trail for Audit mode (extract claims → recompute → stamp). */
export function AuditRunTrail({ audit }: { audit: AuditResult }) {
  const totalCost = audit.steps.reduce((a, s) => a + s.costUsd, 0);
  const models = [...new Set(audit.steps.map((s) => s.model))];
  return (
    <div className="animate-fade-up space-y-4">
      <div>
        <div className="mono text-[9.5px] uppercase tracking-[0.18em] text-green">Audit trail · AI answer audit</div>
        <h2 className="mt-1.5 text-[22px] font-semibold tracking-[-0.025em]">Every claim was recomputed from the file — here is the route.</h2>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "End-to-end", value: formatMs(audit.totalMs) },
          { label: "Nexus calls", value: String(audit.steps.length) },
          { label: "Total cost", value: formatCost(totalCost) },
          { label: "Claims checked", value: String(audit.claims.length) },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-gradient-to-b from-raised to-card px-4 py-3.5">
            <div className="mono text-[9.5px] uppercase tracking-[0.14em] text-faint">{s.label}</div>
            <div className="mono mt-1.5 text-[22px] font-medium tracking-[-0.03em] text-ink">{s.value}</div>
          </div>
        ))}
      </div>
      <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
        <h3 className="mono flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
          <Route className="h-3.5 w-3.5 text-green" /> Nexus Auto route
        </h3>
        <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
          Each step is a separate call with model <span className="mono text-ink-2">auto</span> ({models.length} open-weight model{models.length === 1 ? "" : "s"} used). Served model comes from the{" "}
          <span className="mono text-ink-2">X-Firerouter-Served-Model</span> header.
        </p>
        <div className="thin-scroll mt-3 overflow-x-auto rounded-xl border border-line">
          <table className="w-full border-collapse text-[11.5px]">
            <thead className="bg-paper-2/80">
              <tr>
                {["Step", "Served model", "Latency", "Tokens (in + out)", "Cost", "Status"].map((h) => (
                  <th key={h} className="mono whitespace-nowrap border-b border-line px-2.5 py-2 text-left text-[9px] font-medium uppercase tracking-[0.1em] text-faint">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {audit.steps.map((s, i) => (
                <tr key={i} className="border-b border-line/70 last:border-b-0">
                  <td className="whitespace-nowrap px-2.5 py-2 font-medium text-ink-2">
                    {AUDIT_STEP_LABEL[s.step] ?? s.step}
                    {s.attempt > 1 ? <span className="mono ml-1 text-[10px] text-amber">#{s.attempt}</span> : null}
                  </td>
                  <td className="mono whitespace-nowrap px-2.5 py-2 text-[11px] text-ink">{formatModelName(s.model)}</td>
                  <td className="mono whitespace-nowrap px-2.5 py-2 text-ink-2">{formatMs(s.latencyMs)}</td>
                  <td className="mono whitespace-nowrap px-2.5 py-2 text-muted">
                    {s.promptTokens.toLocaleString()} + {s.completionTokens.toLocaleString()}
                  </td>
                  <td className="mono whitespace-nowrap px-2.5 py-2 text-ink-2">{formatCost(s.costUsd)}</td>
                  <td className="px-2.5 py-2">
                    <span className={`mono rounded-md px-1.5 py-0.5 text-[9.5px] font-medium uppercase tracking-[0.06em] ${s.ok ? "bg-mint/10 text-mint" : "bg-amber-tint text-amber"}`}>{s.ok ? "ok" : "retried"}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="rounded-2xl rounded-2xl border border-line bg-card p-4 sm:p-5">
        <h3 className="mono mb-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Executed verification code</h3>
        <CodeBlock code={audit.code} maxHeight="26rem" />
        <p className="mt-2.5 text-[11px] leading-relaxed text-muted">Run in the browser with Pyodide (Python 3.14 + pandas 3.0) on the recorded rows; re-run on the de-duplicated rows when duplicates exist.</p>
      </section>
    </div>
  );
}

interface AuditTrailProps {
  dataset: Dataset;
  answer: Answer;
  currency: Currency;
  scenario: "recorded" | "deduped";
}

const STEP_LABEL: Record<string, string> = {
  plan: "Plan",
  code: "Write code",
  repair: "Repair",
  narrate: "Ground answer",
};

export default function AuditTrail({ dataset, answer, currency, scenario }: AuditTrailProps) {
  const totalCost = answer.steps.reduce((a, s) => a + s.costUsd, 0);
  const models = [...new Set(answer.steps.map((s) => s.model))];
  const active = scenario === "deduped" && answer.scenarios.deduped ? answer.scenarios.deduped : answer.scenarios.recorded;

  const download = () => {
    const md = buildReportMarkdown(dataset, answer, scenario, currency);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `proofsheet-${dataset.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="animate-fade-up space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="mono text-[9.5px] uppercase tracking-[0.18em] text-green">Audit trail</div>
          <h2 className="mt-1.5 text-[22px] font-semibold tracking-[-0.025em]">Everything a reviewer needs to reproduce this answer.</h2>
        </div>
        <button
          type="button"
          onClick={download}
          className="focus-ring inline-flex items-center gap-1.5 gap-2 rounded-xl border border-line-2 bg-card px-3.5 py-2 text-[12px] font-medium text-ink-2 transition-colors hover:border-green/55 hover:text-green"
        >
          <Download className="h-3.5 w-3.5" /> Export report (.md)
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "End-to-end", value: formatMs(answer.totalMs) },
          { label: "Nexus calls", value: String(answer.steps.length) },
          { label: "Total cost", value: formatCost(totalCost) },
          { label: "Code runs", value: String(answer.codeAttempts) },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-gradient-to-b from-raised to-card px-4 py-3.5">
            <div className="mono text-[9.5px] uppercase tracking-[0.14em] text-faint">{s.label}</div>
            <div className="mono mt-1.5 text-[22px] font-medium tracking-[-0.03em] text-ink">{s.value}</div>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
        <h3 className="mono flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
          <Route className="h-3.5 w-3.5 text-green" /> Nexus Auto route
        </h3>
        <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
          Every step is a separate call with model <span className="mono text-ink-2">auto</span>. Auto picked {models.length} open-weight model{models.length === 1 ? "" : "s"} for this answer; the served model comes from the{" "}
          <span className="mono text-ink-2">X-Firerouter-Served-Model</span> header.
        </p>
        <div className="thin-scroll mt-3 overflow-x-auto rounded-xl border border-line">
          <table className="w-full border-collapse text-[11.5px]">
            <thead className="bg-paper-2/80">
              <tr>
                {["Step", "Served model", "Latency", "Tokens (in + out)", "Cost", "Status"].map((h) => (
                  <th key={h} className="mono whitespace-nowrap border-b border-line px-2.5 py-2 text-left text-[9px] font-medium uppercase tracking-[0.1em] text-faint">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {answer.steps.map((s, i) => (
                <tr key={i} className="border-b border-line/70 last:border-b-0">
                  <td className="whitespace-nowrap px-2.5 py-2 font-medium text-ink-2">
                    {STEP_LABEL[s.step] ?? s.step}
                    {s.attempt > 1 ? <span className="mono ml-1 text-[10px] text-amber">#{s.attempt}</span> : null}
                    {s.step === "narrate" && s.scenario === "deduped" ? <span className="mono ml-1.5 rounded bg-mint/10 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.06em] text-mint">de-duplicated</span> : null}
                  </td>
                  <td className="mono whitespace-nowrap px-2.5 py-2 text-[11px] text-ink">{formatModelName(s.model)}</td>
                  <td className="mono whitespace-nowrap px-2.5 py-2 text-ink-2">{formatMs(s.latencyMs)}</td>
                  <td className="mono whitespace-nowrap px-2.5 py-2 text-muted">
                    {s.promptTokens.toLocaleString()} + {s.completionTokens.toLocaleString()}
                  </td>
                  <td className="mono whitespace-nowrap whitespace-nowrap px-2.5 py-2 text-ink-2">{formatCost(s.costUsd)}</td>
                  <td className="px-2.5 py-2">
                    <span className={`mono rounded-md px-1.5 py-0.5 text-[9.5px] font-medium uppercase tracking-[0.06em] ${s.ok ? "bg-mint/10 text-mint" : "bg-amber-tint text-amber"}`}>{s.ok ? "ok" : "retried"}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
          <h3 className="mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Analysis plan</h3>
          <dl className="mt-3 space-y-3 text-[12.5px]">
            <div>
              <dt className="mono text-[9.5px] uppercase tracking-[0.1em] text-faint">Restated question</dt>
              <dd className="mt-1 text-ink-2">{answer.plan.restated_question}</dd>
            </div>
            <div>
              <dt className="mono text-[9.5px] uppercase tracking-[0.1em] text-faint">Metric</dt>
              <dd className="mt-1 text-ink-2">{answer.plan.metric || "—"}</dd>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <dt className="mono text-[9.5px] uppercase tracking-[0.1em] text-faint">Group by</dt>
                <dd className="mono mt-1 text-[11.5px] text-ink-2">{answer.plan.group_by.length ? answer.plan.group_by.join(", ") : "—"}</dd>
              </div>
              <div>
                <dt className="mono text-[9.5px] uppercase tracking-[0.1em] text-faint">Time range</dt>
                <dd className="mt-1 text-ink-2">{answer.plan.time_range || "—"}</dd>
              </div>
            </div>
            {answer.plan.assumptions.length > 0 && (
              <div>
                <dt className="mono text-[9.5px] uppercase tracking-[0.1em] text-faint">Plan assumptions</dt>
                <dd className="mt-1.5">
                  <ul className="space-y-1 text-ink-2">
                    {answer.plan.assumptions.map((a, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-green" />
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            )}
          </dl>
        </section>

        <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
          <h3 className="mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Deterministic data profile</h3>
          <ul className="mt-3 space-y-2.5">
            {dataset.flags.length === 0 && <li className="text-[12.5px] text-muted">No data-quality flags were detected.</li>}
            {dataset.flags.map((f) => (
              <li key={f.id} className="text-[12px] leading-relaxed">
                <span className={`mono mr-1.5 rounded px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-[0.06em] ${f.severity === "material" ? "bg-amber-tint text-amber" : "bg-paper-2 text-muted"}`}>{f.severity}</span>
                <span className="font-medium text-ink-2">{f.title}</span> <span className="text-muted">— {f.detail}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
        <h3 className="mono mb-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Executed code</h3>
        <CodeBlock code={answer.code} maxHeight="26rem" />
        <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
          Run in the browser with Pyodide (Python 3.14 + pandas 3.0). The same code produced the recorded and de-duplicated scenarios when duplicates exist.
        </p>
      </section>

      <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
        <h3 className="mono mb-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Computed result object</h3>
        <pre className="thin-scroll code-block max-h-[24rem] overflow-auto rounded-xl border border-line bg-paper/70 p-3.5 text-[11px] text-ink-2">{JSON.stringify(active.result, null, 2)}</pre>
      </section>
    </div>
  );
}
