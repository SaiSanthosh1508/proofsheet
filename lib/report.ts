import { formatValue } from "./format";
import type { Answer, Currency, Dataset } from "./types";

export function substituteFacts(text: string, answer: Answer, scenario: "recorded" | "deduped", currency: Currency): string {
  const active = scenario === "deduped" && answer.scenarios.deduped ? answer.scenarios.deduped : answer.scenarios.recorded;
  const byId = new Map(active.facts.map((f) => [f.id, f]));
  return text.replace(/\[\[(\d+)\]\]/g, (m) => {
    const fact = byId.get(Number(m.slice(2, -2)));
    return fact ? formatValue(fact.value, fact.format, currency) : m;
  });
}

export function buildReportMarkdown(dataset: Dataset, answer: Answer, scenario: "recorded" | "deduped", currency: Currency): string {
  const active = scenario === "deduped" && answer.scenarios.deduped ? answer.scenarios.deduped : answer.scenarios.recorded;
  const { result } = active;
  const lines: string[] = [];
  lines.push(`# ProofSheet report — ${dataset.name}`);
  lines.push("");
  lines.push(`Generated: ${new Date(answer.generatedAt).toLocaleString("en-GB", { timeZone: "UTC" })} UTC`);
  if (dataset.sourceUrl) lines.push(`Source: ${dataset.sourceUrl} (${dataset.license ?? "see source"})`);
  lines.push(`Rows: ${dataset.rows.length} · Columns: ${dataset.columns.length} · Basis: ${scenario === "deduped" ? `de-duplicated (${dataset.dedupedRows.length} rows)` : `as recorded (${dataset.rows.length} rows)`}`);
  lines.push("");
  lines.push(`## Question`);
  lines.push(answer.question);
  lines.push("");
  lines.push(`## Answer`);
  lines.push(substituteFacts(active.narrative.text, answer, scenario, currency));
  lines.push("");
  lines.push(`**${result.headline.label}:** ${formatValue(result.headline.value, result.headline.format, currency)}`);
  if (result.kpis.length > 0) {
    lines.push("");
    for (const k of result.kpis) lines.push(`- ${k.label}: ${formatValue(k.value, k.format, currency)}`);
  }
  if (answer.materialDifference && answer.scenarios.deduped) {
    const md = answer.materialDifference;
    lines.push("");
    lines.push(`> **Data-quality impact:** ${dataset.duplicateRowCount} exact duplicate rows shift the headline by ${md.delta >= 0 ? "+" : "-"}${formatValue(Math.abs(md.delta), result.headline.format, currency)} (${md.pct >= 0 ? "+" : "-"}${Math.abs(md.pct).toFixed(2)}%) versus the de-duplicated file.`);
  }
  if (result.chart) {
    lines.push("");
    lines.push(`## ${result.chart.title || "Breakdown"}`);
    lines.push(`| ${result.chart.x_label || "Label"} | ${result.chart.y_label || "Value"} |`);
    lines.push("| --- | ---: |");
    for (const d of result.chart.data) lines.push(`| ${d.label.replace(/\|/g, "/")} | ${formatValue(d.value, result.chart.format, currency)} |`);
  }
  if (result.table) {
    lines.push("");
    lines.push("## Supporting table");
    lines.push(`| ${result.table.columns.map((c) => c.label).join(" | ")} |`);
    lines.push(`| ${result.table.columns.map((c) => (c.format === "text" ? "---" : "---:")).join(" | ")} |`);
    for (const row of result.table.rows) {
      lines.push(`| ${result.table.columns.map((c) => {
        const v = row[c.key];
        const text = typeof v === "number" ? formatValue(v, c.format, currency) : String(v ?? "");
        return text.replace(/\|/g, "/");
      }).join(" | ")} |`);
    }
  }
  lines.push("");
  lines.push("## Data-quality flags (deterministic profiler)");
  if (dataset.flags.length === 0) lines.push("No flags.");
  for (const f of dataset.flags) lines.push(`- **[${f.severity}] ${f.title}** — ${f.detail}`);
  lines.push("");
  lines.push("## Method notes");
  for (const a of [...answer.plan.assumptions, ...result.assumptions]) lines.push(`- ${a}`);
  if (result.notes) lines.push(`- ${result.notes}`);
  lines.push("");
  lines.push("## Nexus Auto route");
  lines.push("| Step | Attempt | Served model | Latency | Prompt tok | Completion tok | Cost (USD) | OK |");
  lines.push("| --- | ---: | --- | ---: | ---: | ---: | ---: | --- |");
  for (const s of answer.steps) {
    lines.push(`| ${s.step} | ${s.attempt} | ${s.model} | ${Math.round(s.latencyMs)} ms | ${s.promptTokens} | ${s.completionTokens} | ${s.costUsd.toFixed(6)} | ${s.ok ? "yes" : "no"} |`);
  }
  lines.push("");
  lines.push("## Executed code (Python / pandas, run locally in Pyodide)");
  lines.push("```python");
  lines.push(answer.code);
  lines.push("```");
  lines.push("");
  lines.push(`_Computed in the browser sandbox on ${dataset.rows.length} rows. Source rows traced: ${active.sourceRows.length}._`);
  return lines.join("\n");
}
