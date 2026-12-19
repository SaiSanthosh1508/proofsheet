import { readFileSync } from "node:fs";
import { join } from "node:path";
import { decodeTextBuffer, parseCsvText } from "../lib/parse";
import { profileDataset } from "../lib/profiler";
import { auditAnswer } from "../lib/claims";
import { createDirectCaller } from "../lib/nexusDirect";
import { createNodeCheckRunner, readEnvLocal } from "../lib/nodeRunner";

const SAMPLE_WRONG_ANSWER = `Defra's March 2024 spend file totals £410,812,523.75 across 2,249 rows. The average Amount per row was £182,665.00, and 10 rows had negative amounts totalling −£13,883,343.94. The largest single payment was £20,376,695 to the Department for Levelling Up. There were 39 exact duplicate rows, and spending grew 4.2% year on year.`;

async function main() {
  const env = readEnvLocal();
  const key = process.env.FIREWORKS_API_KEY ?? env.FIREWORKS_API_KEY;
  if (!key) throw new Error("FIREWORKS_API_KEY missing");
  const buf = readFileSync(join("public", "datasets", "defra-spend-march-2024.csv"));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
  const { columns, rows } = parseCsvText(decodeTextBuffer(ab));
  const dataset = profileDataset(rows, columns, { name: "Defra spend · Mar 2024", currency: "GBP" });
  const answerText = process.argv[2] ?? SAMPLE_WRONG_ANSWER;
  const t0 = Date.now();
  const result = await auditAnswer(dataset, answerText, {
    callModel: createDirectCaller(key),
    runPython: createNodeCheckRunner(),
    runCheckPython: createNodeCheckRunner(),
    onProgress: (p) => process.stdout.write(`[${p.step}:${p.status}${p.log ? ` ${p.log.model} ${p.log.latencyMs}ms` : ""}${p.detail ? ` ${p.detail}` : ""}] `),
  });
  console.log(`\n\n=== AUDIT (${Date.now() - t0}ms, ${result.steps.length} calls) ===`);
  console.log("VERDICT:", result.verdictText);
  for (const c of result.claims) {
    console.log(`\n#${c.id} [${c.verdict.toUpperCase()}] ${c.text}`);
    console.log(`   claimed ${c.claimedFormatted} · computed ${c.computedFormatted}${c.delta !== null ? ` · delta ${c.delta.toFixed(2)} (${c.pct?.toFixed(3)}%)` : ""}${c.dedupedComputed !== null ? ` · deduped ${c.dedupedComputed}` : ""}`);
    console.log(`   why: ${c.explanation}`);
    console.log(`   rows: ${c.sourceRows.length}`);
  }
  console.log("\n--- code ---\n" + result.code);
}

main().catch((e) => {
  console.error("\nAUDIT SMOKE FAILED:", e?.message ?? e);
  process.exit(1);
});
