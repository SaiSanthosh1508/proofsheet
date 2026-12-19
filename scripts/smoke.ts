import { readFileSync } from "node:fs";
import { join } from "node:path";
import { decodeTextBuffer, parseCsvText } from "../lib/parse";
import { profileDataset } from "../lib/profiler";
import { runPipeline } from "../lib/pipeline";
import { createDirectCaller } from "../lib/nexusDirect";
import { createNodeRunner, readEnvLocal } from "../lib/nodeRunner";
import { formatValue } from "../lib/format";

async function main() {
  const env = readEnvLocal();
  const key = process.env.FIREWORKS_API_KEY ?? env.FIREWORKS_API_KEY;
  if (!key) throw new Error("FIREWORKS_API_KEY missing (.env.local)");

  const file = process.argv[2] ?? "defra-spend-march-2024.csv";
  const question = process.argv[3] ?? "Which supplier received the most money in total, and how much was it?";
  const currency = file.startsWith("defra") || file.startsWith("hmt") ? "GBP" : "USD";
  const buf = readFileSync(join("public", "datasets", file));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
  const { columns, rows } = parseCsvText(decodeTextBuffer(ab));
  const t0 = Date.now();
  const dataset = profileDataset(rows, columns, { name: file, currency });
  console.log(`profile: ${rows.length} rows, ${columns.length} cols, ${dataset.flags.length} flags, ${Date.now() - t0}ms`);
  const runner = createNodeRunner();
  await runner("def analyze(df):\n    return {}", rows); // warm pandas

  const answer = await runPipeline(dataset, question, {
    callModel: createDirectCaller(key),
    runPython: runner,
    onProgress: (p) => {
      if (p.status === "start") process.stdout.write(`\n[${p.step}] … `);
      else if (p.log) process.stdout.write(`${p.status} (${p.log.model}, ${p.log.latencyMs}ms, ${p.log.promptTokens}+${p.log.completionTokens} tok, $${p.log.costUsd.toFixed(5)}) `);
      else process.stdout.write(`${p.status}${p.detail ? ` — ${p.detail}` : ""} `);
    },
  });
  console.log(`\n\n=== ANSWER (${answer.totalMs}ms, code attempts ${answer.codeAttempts}) ===`);
  const rec = answer.scenarios.recorded;
  console.log("narrative:", rec.narrative.text, rec.narrative.grounded ? "(grounded)" : "(fallback)");
  for (const f of rec.facts.slice(0, 8)) console.log(`  [[${f.id}]] ${f.formatted} — ${f.label}`);
  console.log("headline:", rec.result.headline);
  console.log("kpis:", rec.result.kpis);
  console.log("chart:", rec.result.chart ? `${rec.result.chart.type} ${rec.result.chart.data.length} pts: ${rec.result.chart.data.slice(0, 5).map((d) => `${d.label}=${formatValue(d.value, rec.result.chart!.format, currency)}`).join(", ")}` : "none");
  console.log("table rows:", rec.result.table?.rows.length ?? 0, "source_rows:", rec.sourceRows.length);
  console.log("assumptions:", rec.result.assumptions);
  if (answer.materialDifference) {
    const md = answer.materialDifference;
    console.log(`material difference: recorded ${md.recordedHeadline} vs deduped ${md.dedupedHeadline} (${md.pct.toFixed(2)}%)`);
    console.log("deduped narrative:", answer.scenarios.deduped?.narrative.text);
  } else console.log("material difference: none");
  console.log("\n--- code ---\n" + answer.code);
  console.log("\n--- plan ---\n" + JSON.stringify(answer.plan, null, 2));
  const totalCost = answer.steps.reduce((a, s) => a + s.costUsd, 0);
  console.log(`\nsteps: ${answer.steps.map((s) => `${s.step}#${s.attempt}:${s.model}:${s.ok ? "ok" : "fail"}`).join(" | ")}`);
  console.log(`total cost: $${totalCost.toFixed(5)}`);
}

main().catch((e) => {
  console.error("\nSMOKE FAILED:", e?.message ?? e);
  process.exit(1);
});
