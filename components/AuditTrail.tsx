"use client";

import { Download, Route } from "lucide-react";
import { formatCost, formatModelName, formatMs } from "@/lib/format";
import { buildReportMarkdown } from "@/lib/report";
import type { Answer, Currency, Dataset } from "@/lib/types";
import { CodeBlock } from "./ReceiptsDrawer";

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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[17px] font-semibold tracking-[-0.02em]">Audit trail</h2>
          <p className="text-[12.5px] text-muted">Everything a reviewer needs to reproduce and defend this answer.</p>
        </div>
        <button
          type="button"
          onClick={download}
          className="inline-flex items-center gap-1.5 rounded-xl rounded-xl border border-line bg-card px-3 py-2 text-[12.5px] font-medium text-ink-2 transition-colors hover:border-green/50 hover:text-green"
        >
          <Download className="h-3.5 w-3.5" /> Export report (.md)
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { label: "End-to-end", value: formatMs(answer.totalMs) },
          { label: "Nexus calls", value: String(answer.steps.length) },
          { label: "Total cost", value: formatCost(totalCost) },
          { label: "Code runs", value: String(answer.codeAttempts) },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-line bg-card px-3.5 py-3">
            <div className="text-[11px] text-muted">{s.label}</div>
            <div className="mono mt-1 text-[18px] font-semibold tracking-[-0.02em] text-ink">{s.value}</div>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-line bg-card p-4 shadow-card">
        <h3 className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.1em] text-faint">
          <Route className="h-3.5 w-3.5" /> Nexus Auto route
        </h3>
        <p className="mt-1 text-[12px] text-muted">
          Every step is a separate call with model <span className="mono">auto</span>. Auto picked {models.length} open-weight model{models.length === 1 ? "" : "s"} for this answer; served model comes from the{" "}
          <span className="mono">X-Firerouter-Served-Model</span> header.
        </p>
        <div className="thin-scroll mt-3 overflow-x-auto rounded-xl border border-line">
          <table className="w-full border-collapse text-[12px]">
            <thead className="bg-paper-2/80">
              <tr>
                {["Step", "Attempt", "Served model", "Latency", "Prompt tok", "Completion tok", "Cost", "Status"].map((h) => (
                  <th key={h} className="whitespace-nowrap border-b border-line px-3 py-2 text-left text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {answer.steps.map((s, i) => (
                <tr key={i} className="border-b border-line/60 last:border-b-0">
                  <td className="whitespace-nowrap px-3 py-2 font-medium text-ink-2">{STEP_LABEL[s.step] ?? s.step}</td>
                  <td className="mono px-3 py-2 text-muted">{s.attempt}</td>
                  <td className="mono whitespace-nowrap px-3 py-2 text-[11.5px] text-ink">{formatModelName(s.model)}</td>
                  <td className="mono px-3 py-2 text-ink-2">{formatMs(s.latencyMs)}</td>
                  <td className="mono px-3 py-2 text-muted">{s.promptTokens.toLocaleString()}</td>
                  <td className="mono px-3 py-2 text-muted">{s.completionTokens.toLocaleString()}</td>
                  <td className="mono px-3 py-2 text-ink-2">{formatCost(s.costUsd)}</td>
                  <td className="px-3 py-2">
                    <span className={`mono rounded-md px-1.5 py-0.5 text-[10.5px] font-medium ${s.ok ? "bg-green-tint text-green" : "bg-amber-tint text-amber"}`}>{s.ok ? "ok" : "retried"}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-card p-4 shadow-card">
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-faint">Analysis plan</h3>
          <dl className="mt-2 space-y-2 text-[12.5px]">
            <div>
              <dt className="text-[11px] font-medium text-faint">Restated question</dt>
              <dd className="text-ink-2">{answer.plan.restated_question}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-faint">Metric</dt>
              <dd className="text-ink-2">{answer.plan.metric || "—"}</dd>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <dt className="text-[11px] font-medium text-faint">Group by</dt>
                <dd className="mono text-[11.5px] text-ink-2">{answer.plan.group_by.length ? answer.plan.group_by.join(", ") : "—"}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-faint">Time range</dt>
                <dd className="text-ink-2">{answer.plan.time_range || "—"}</dd>
              </div>
            </div>
            {answer.plan.assumptions.length > 0 && (
              <div>
                <dt className="text-[11px] font-medium text-faint">Assumptions</dt>
                <dd>
                  <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-ink-2">
                    {answer.plan.assumptions.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            )}
          </dl>
        </section>

        <section className="rounded-2xl border border-line bg-card p-4 shadow-card">
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-faint">Deterministic data profile</h3>
          <ul className="mt-2 space-y-2">
            {dataset.flags.length === 0 && <li className="text-[12.5px] text-muted">No data-quality flags were detected.</li>}
            {dataset.flags.map((f) => (
              <li key={f.id} className="text-[12.5px] leading-relaxed">
                <span className={`mono mr-1.5 rounded-md rounded px-1.5 py-0.5 text-[10px] font-medium uppercase ${f.severity === "material" ? "bg-amber-tint text-amber" : "bg-paper-2 text-muted"}`}>{f.severity}</span>
                <span className="font-medium text-ink-2">{f.title}</span> <span className="text-muted">— {f.detail}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-line bg-card p-4 shadow-card">
        <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-faint">Executed code</h3>
        <CodeBlock code={answer.code} maxHeight="26rem" />
        <p className="mt-2 text-[11.5px] text-muted">
          Run in the browser with Pyodide (Python 3.14 + pandas 3.0). The same code produced the recorded and de-duplicated scenarios when duplicates exist.
        </p>
      </section>

      <section className="rounded-2xl border border-line bg-card p-4 shadow-card">
        <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-faint">Computed result object</h3>
        <pre className="thin-scroll max-h-[24rem] overflow-auto rounded-xl border border-line bg-paper/60 p-3 code-block text-[11.5px] text-ink-2">{JSON.stringify(active.result, null, 2)}</pre>
      </section>
    </div>
  );
}
