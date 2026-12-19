import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { decodeTextBuffer, parseCsvText } from "../lib/parse";
import { profileDataset } from "../lib/profiler";
import { runPipeline } from "../lib/pipeline";
import { createDirectCaller } from "../lib/nexusDirect";
import { createNodeRunner, readEnvLocal } from "../lib/nodeRunner";
import { formatValue } from "../lib/format";
import type { Answer, Dataset, ModelCaller, ModelMessage, PythonRunner, Row } from "../lib/types";

interface EvalQuestion {
  id: string;
  dataset: string;
  question: string;
  reference: string;
  trap?: string;
}

interface DatasetSpec {
  file: string;
  name: string;
  currency: "GBP" | "USD";
}

const DATASETS: Record<string, DatasetSpec> = {
  defra: { file: "defra-spend-march-2024.csv", name: "Defra spend · Mar 2024", currency: "GBP" },
  hmt: { file: "hmt-spend-jan-2019.csv", name: "HM Treasury spend · Jan 2019", currency: "GBP" },
  nyc311: { file: "nyc311-sample.csv", name: "NYC 311 requests · sample", currency: "USD" },
};

const BASELINE_SYSTEM = `You are a careful data analyst. Answer the user's question about the dataset using the profile and the full CSV data provided. You cannot execute code, so reason carefully from the data.
Return STRICT JSON only: {"answer": <number or short string>, "explanation": "one or two sentences"}`;

function csvSample(rows: Row[], columns: string[], n = 20): string {
  const esc = (v: unknown) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [columns.map(esc).join(",")];
  for (const r of rows.slice(0, n)) lines.push(columns.map((c) => esc(r[c])).join(","));
  return lines.join("\n");
}

function numbersIn(value: unknown): number[] {
  if (typeof value === "number" && Number.isFinite(value)) return [value];
  if (typeof value !== "string") return [];
  const out: number[] = [];
  for (const m of value.matchAll(/-?\d[\d,]*(?:\.\d+)?/g)) {
    const n = Number(m[0].replace(/,/g, ""));
    if (Number.isFinite(n)) out.push(n);
  }
  return out;
}

function matches(actual: number[], expected: number): boolean {
  // Within 0.05% (or half a unit for small counts): tight enough that a £480k miss on a £411M total fails.
  const tol = Math.max(0.5, Math.abs(expected) * 0.0005);
  return actual.some((a) => Math.abs(a - expected) <= tol);
}

function extractJson(text: string): unknown {
  const s = text.indexOf("{");
  const e = text.lastIndexOf("}");
  if (s === -1 || e === -1) throw new Error("no json");
  return JSON.parse(text.slice(s, e + 1));
}

function candidateNumbers(answer: Answer): number[] {
  // Strict: only the recorded headline counts. KPIs or table cells matching by coincidence do not pass a question.
  const v = answer.scenarios.recorded.result.headline.value;
  return typeof v === "number" ? [v] : [];
}

async function runReference(code: string, rows: Row[], runner: PythonRunner): Promise<number> {
  // Reuse the sandbox runner by wrapping the reference expression in an analyze-style result.
  const wrapped = `def analyze(df):\n    return {"headline": {"label": "ref", "value": ${code}, "format": "number"}, "kpis": [], "source_rows": [], "assumptions": []}\n`;
  const res = await runner(wrapped, rows);
  if (!res.ok || !res.result) throw new Error(`reference failed: ${res.error}`);
  const v = res.result.headline.value;
  if (typeof v !== "number") throw new Error(`reference not numeric: ${String(v)}`);
  return v;
}

interface BaselineOutcome {
  ok: boolean;
  failed?: boolean; // true = no parseable answer after all retries -> excluded from the baseline denominator
  value?: number;
  explanation: string;
  latencyMs: number;
  raw: string;
  model: string;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function runBaseline(call: ModelCaller, dataset: Dataset, question: string): Promise<BaselineOutcome> {
  const baseMessages: ModelMessage[] = [
    { role: "system", content: BASELINE_SYSTEM },
    {
      role: "user",
      content: `DATASET PROFILE\n${dataset.promptProfile}\n\nFULL DATA (all ${dataset.rows.length} rows, CSV)\n${csvSample(dataset.rows, dataset.columns, dataset.rows.length)}\n\nQUESTION\n${question}`,
    },
  ];
  const MAX_ATTEMPTS = 3;
  let raw = "";
  let model = "—";
  let latencyMs = 0;
  let lastError = "";
  // Generous baseline: up to 3 attempts. Transient empty responses and thrown errors are retried with backoff;
  // a prose answer is nudged once to return JSON. Only a parseable numeric answer counts as an answer.
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const messages: ModelMessage[] =
        attempt > 0 && raw.trim()
          ? [...baseMessages, { role: "assistant", content: raw }, { role: "user", content: 'Return ONLY the JSON object now: {"answer": <number>, "explanation": "one sentence"}' }]
          : baseMessages;
      // Reasoning models spend tokens thinking before answering; caps below ~16k produced empty content on large CSVs.
      const resp = await call(messages, { temperature: 0.1, maxTokens: 16384 });
      latencyMs += resp.latencyMs;
      if (resp.servedModel && resp.servedModel !== "auto") model = resp.servedModel;
      if (!resp.content.trim()) {
        lastError = "empty response";
        await sleep(600 * (attempt + 1));
        continue;
      }
      raw = resp.content;
      let parsed: { answer?: unknown; explanation?: unknown } | null = null;
      try {
        parsed = extractJson(raw) as { answer?: unknown; explanation?: unknown };
      } catch {
        parsed = null;
      }
      if (parsed && parsed.answer !== undefined) {
        const nums = numbersIn(parsed.answer);
        if (nums.length > 0) {
          return {
            ok: true,
            value: nums[0],
            explanation: typeof parsed.explanation === "string" ? parsed.explanation : "",
            latencyMs,
            raw,
            model,
          };
        }
        // A parseable JSON answer without a number (e.g. a category name) is a real answer — count it as wrong, not excluded.
        if (typeof parsed.answer === "string" && parsed.answer.trim()) {
          return {
            ok: true,
            value: undefined,
            explanation: `${typeof parsed.explanation === "string" ? parsed.explanation : ""} [non-numeric answer: ${parsed.answer.slice(0, 80)}]`,
            latencyMs,
            raw,
            model,
          };
        }
        lastError = "non-numeric answer";
      } else {
        lastError = parsed ? "answer field missing" : "no json";
      }
    } catch (e) {
      lastError = `error: ${(e as Error).message}`;
      await sleep(500 * (attempt + 1));
    }
  }
  return {
    ok: false,
    failed: true,
    explanation: raw ? `no parseable answer after ${MAX_ATTEMPTS} attempts: ${raw.slice(0, 180)}` : lastError,
    latencyMs,
    raw,
    model,
  };
}

interface RowResult {
  id: string;
  dataset: string;
  question: string;
  trap?: string;
  expected: number;
  proofsheet: { ok: boolean; value?: number; dedupedValue?: number; correct: boolean; latencyMs: number; calls: number; costUsd: number; flaggedDuplicates: boolean; grounded: boolean; models: string[]; error?: string };
  baseline: { ok: boolean; failed?: boolean; value?: number; correct: boolean; latencyMs: number; mentionsTrap: boolean; explanation: string; model: string };
}

async function main() {
  const env = readEnvLocal();
  const key = process.env.FIREWORKS_API_KEY ?? env.FIREWORKS_API_KEY;
  if (!key) throw new Error("FIREWORKS_API_KEY missing (.env.local)");
  const baselineOnly = process.argv.includes("--baseline-only");
  const onlyArg = process.argv[2] && !process.argv[2].startsWith("--") ? new Set(process.argv[2].split(",")) : null;
  const existing: RowResult[] = baselineOnly ? (JSON.parse(readFileSync(join("eval", "results.json"), "utf8")) as RowResult[]) : [];

  const questions = JSON.parse(readFileSync(join("eval", "questions.json"), "utf8")) as EvalQuestion[];
  const call = createDirectCaller(key);
  const runner = createNodeRunner();

  const datasets = new Map<string, Dataset>();
  for (const [id, spec] of Object.entries(DATASETS)) {
    const buf = readFileSync(join("public", "datasets", spec.file));
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
    const { columns, rows } = parseCsvText(decodeTextBuffer(ab));
    datasets.set(id, profileDataset(rows, columns, { name: spec.name, currency: spec.currency }));
  }
  await runner("def analyze(df):\n    return {}", datasets.get("defra")!.rows);

  const results: RowResult[] = baselineOnly ? [...existing] : [];
  for (const q of questions) {
    if (onlyArg && !onlyArg.has(q.id)) continue;
    const ds = datasets.get(q.dataset)!;
    process.stdout.write(`${q.id} ${q.dataset}: `);
    const prev = baselineOnly ? existing.find((r) => r.id === q.id) : undefined;

    let expected: number;
    let ps: RowResult["proofsheet"];
    if (prev) {
      expected = prev.expected;
      ps = prev.proofsheet;
    } else {
      expected = await runReference(q.reference, ds.rows, runner);
      try {
        const answer = await runPipeline(ds, q.question, { callModel: call, runPython: runner });
        const nums = candidateNumbers(answer);
        const correct = matches(nums, expected);
        const dedupedHeadline = answer.scenarios.deduped?.result.headline.value;
        ps = {
          ok: true,
          value: nums[0],
          dedupedValue: typeof dedupedHeadline === "number" ? dedupedHeadline : undefined,
          correct,
          latencyMs: answer.totalMs,
          calls: answer.steps.length,
          costUsd: answer.steps.reduce((a, s) => a + s.costUsd, 0),
          flaggedDuplicates: Boolean(answer.materialDifference),
          grounded: answer.scenarios.recorded.narrative.grounded,
          models: [...new Set(answer.steps.map((s) => s.model))],
        };
      } catch (e) {
        ps = { ok: false, correct: false, latencyMs: 0, calls: 0, costUsd: 0, flaggedDuplicates: false, grounded: false, models: [], error: (e as Error).message.slice(0, 200) };
      }
    }

    const base = await runBaseline(call, ds, q.question);
    const baseCorrect = base.ok && base.value !== undefined && matches([base.value], expected);
    const mentionsTrap = base.ok && /duplicat/i.test(base.explanation);

    const row: RowResult = {
      id: q.id,
      dataset: q.dataset,
      question: q.question,
      trap: q.trap,
      expected,
      proofsheet: ps,
      baseline: {
        ok: base.ok,
        failed: base.failed,
        value: base.value,
        correct: baseCorrect,
        latencyMs: base.latencyMs,
        mentionsTrap,
        explanation: base.explanation.slice(0, 240),
        model: base.model,
      },
    };
    const existingIdx = results.findIndex((r) => r.id === q.id);
    if (existingIdx >= 0) results[existingIdx] = row;
    else results.push(row);
    console.log(
      `expected=${expected} | ProofSheet ${ps.correct ? "PASS" : "FAIL"}${ps.flaggedDuplicates ? " [dup-flag]" : ""} (${ps.value ?? "?"}) ${Math.round(ps.latencyMs)}ms | baseline ${base.failed ? "EXCLUDED" : baseCorrect ? "PASS" : "FAIL"} (${base.value ?? "?"}) ${Math.round(base.latencyMs)}ms`,
    );
    writeFileSync(join("eval", "results.json"), JSON.stringify(results, null, 2));
  }

  const n = results.length;
  const psCorrect = results.filter((r) => r.proofsheet.correct).length;
  const baseAnswered = results.filter((r) => !r.baseline.failed);
  const baseFailed = results.length - baseAnswered.length;
  const baseCorrect = baseAnswered.filter((r) => r.baseline.correct).length;
  const trapRows = results.filter((r) => r.trap);
  const dupTrapRows = trapRows.filter((r) => /duplicat/i.test(r.trap ?? ""));
  const psFlagged = dupTrapRows.filter((r) => r.proofsheet.flaggedDuplicates).length;
  const dupTrapAnswered = dupTrapRows.filter((r) => !r.baseline.failed);
  const baseMentioned = dupTrapAnswered.filter((r) => r.baseline.mentionsTrap).length;
  const psTrapHandled = trapRows.filter((r) => (/duplicat/i.test(r.trap ?? "") ? r.proofsheet.flaggedDuplicates : r.proofsheet.correct)).length;
  const trapAnswered = trapRows.filter((r) => !r.baseline.failed);
  const baseTrapHandled = trapAnswered.filter((r) => (/duplicat/i.test(r.trap ?? "") ? r.baseline.mentionsTrap : r.baseline.correct)).length;
  const psAvgMs = Math.round(results.reduce((a, r) => a + r.proofsheet.latencyMs, 0) / Math.max(1, n));
  const baseAvgMs = Math.round(baseAnswered.reduce((a, r) => a + r.baseline.latencyMs, 0) / Math.max(1, baseAnswered.length));
  const psCost = results.reduce((a, r) => a + r.proofsheet.costUsd, 0);
  const grounded = results.filter((r) => r.proofsheet.grounded).length;
  const modelCounts: Record<string, number> = {};
  const baselineModelCounts: Record<string, number> = {};
  for (const r of results) {
    for (const m of r.proofsheet.models) modelCounts[m] = (modelCounts[m] ?? 0) + 1;
    if (!r.baseline.failed) baselineModelCounts[r.baseline.model] = (baselineModelCounts[r.baseline.model] ?? 0) + 1;
  }

  const md: string[] = [];
  md.push("# ProofSheet eval — ProofSheet vs single-shot LLM baseline");
  md.push("");
  md.push(`Generated: ${new Date().toISOString()} · Model: Nexus Auto (open-weight routing) · Datasets: Defra Mar 2024 spend, HM Treasury Jan 2019 spend, NYC 311 sample (1,500 rows)`);
  md.push("");
  md.push(`- **Numeric accuracy (headline within 0.05%):** ProofSheet **${psCorrect}/${n}** vs single-shot baseline **${baseCorrect}/${baseAnswered.length}**${baseFailed > 0 ? ` (${baseFailed} question${baseFailed === 1 ? "" : "s"} excluded: no parseable answer after 3 attempts)` : ""}`);
  md.push(`- **Duplicate trap surfaced** (material duplicate scenario flagged vs baseline explanation mentions duplicates): ProofSheet **${psFlagged}/${dupTrapRows.length}** vs baseline **${baseMentioned}/${dupTrapAnswered.length}**`);
  md.push(`- **All traps handled** (duplicates flagged; non-duplicate traps answered correctly): ProofSheet **${psTrapHandled}/${trapRows.length}** vs baseline **${baseTrapHandled}/${trapAnswered.length}**`);
  md.push(`- **Narrative grounded** (no typed digits): ${grounded}/${n}`);
  md.push(`- **Average end-to-end latency:** ProofSheet ${psAvgMs} ms (${(psAvgMs / 1000).toFixed(1)}s, 3–4 Nexus calls) vs baseline ${baseAvgMs} ms (1–3 calls)`);
  md.push(`- **Total cost across ${n} questions:** $${psCost.toFixed(4)} for ProofSheet`);
  md.push(`- **Served models (ProofSheet steps):** ${Object.entries(modelCounts).map(([m, c]) => `${m} ×${c}`).join(", ")}`);
  md.push(`- **Served models (baseline):** ${Object.entries(baselineModelCounts).map(([m, c]) => `${m} ×${c}`).join(", ")}`);
  md.push("");
  md.push("| ID | Dataset | Question | Expected | ProofSheet | Baseline | ProofSheet ms | Baseline ms | Trap |");
  md.push("| --- | --- | --- | ---: | --- | --- | ---: | ---: | --- |");
  for (const r of results) {
    const baseCell = r.baseline.failed ? "— excluded (no parseable answer)" : `${r.baseline.correct ? "✅" : "❌"} ${r.baseline.value !== undefined ? formatValue(r.baseline.value, "number") : ""}`;
    md.push(
      `| ${r.id} | ${r.dataset} | ${r.question} | ${formatValue(r.expected, "number")} | ${r.proofsheet.correct ? "✅" : "❌"} ${r.proofsheet.value !== undefined ? formatValue(r.proofsheet.value, "number") : r.proofsheet.error ?? ""} | ${baseCell} | ${Math.round(r.proofsheet.latencyMs)} | ${Math.round(r.baseline.latencyMs)} | ${r.trap ? (r.proofsheet.flaggedDuplicates ? "flagged" : r.proofsheet.correct ? "handled" : "not flagged") + " / baseline " + (r.baseline.failed ? "excluded" : r.baseline.mentionsTrap ? "mentions" : r.baseline.correct ? "handled" : "silent") : ""} |`,
    );
  }
  md.push("");
  md.push("## Notes");
  md.push("- Ground truth is computed deterministically from the bundled CSVs by a reference pandas expression stored in `eval/questions.json`.");
  md.push("- Baseline = same Nexus Auto model given the schema/profile (which includes the duplicate-impact note) and the FULL CSV (every row, not a sample), answering in one shot with no code execution (the usual 'paste your CSV into a chatbot' workflow). It is a deliberately generous baseline: it gets all the data, is told about the trap, gets up to 3 attempts, and is nudged to JSON if it answers in prose.");
  md.push("- Baseline rows that never produced a parseable numeric answer after 3 attempts are excluded from the baseline denominator (shown as '— excluded'), not counted as wrong. ProofSheet is scored on all questions.");
  md.push("- ProofSheet accuracy is measured on the recorded headline only (KPIs and table cells are not accepted as substitutes).");
  md.push("- ProofSheet = plan → code → local pandas execution → validation/repair → grounded narrative → duplicate scenario check.");
  md.push("- Latency is end-to-end wall time through a local Next.js route: 3–4 sequential Nexus calls plus local Pyodide execution.");
  md.push("- Token count, spend and savings are not judging criteria; they are reported for reproducibility.");
  md.push("");
  writeFileSync(join("eval", "results.md"), md.join("\n"));
  writeFileSync(
    join("public", "eval-results.json"),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        totals: {
          n,
          psCorrect,
          baseCorrect,
          baseAnswered: baseAnswered.length,
          baseFailed,
          trapTotal: trapRows.length,
          psFlagged,
          baseMentioned,
          grounded,
          psAvgMs,
          baseAvgMs,
          psCost,
          modelCounts,
          baselineModelCounts,
        },
        results,
      },
      null,
      2,
    ),
  );
  console.log(
    `\nDONE: ProofSheet ${psCorrect}/${n} vs baseline ${baseCorrect}/${baseAnswered.length} (excluded ${baseFailed}); dup traps flagged ${psFlagged}/${dupTrapRows.length} vs mentioned ${baseMentioned}/${dupTrapAnswered.length}; all traps ${psTrapHandled}/${trapRows.length} vs ${baseTrapHandled}/${trapAnswered.length}; grounded ${grounded}/${n}; avg ${psAvgMs}ms vs ${baseAvgMs}ms`,
  );
}

main().catch((e) => {
  console.error("EVAL FAILED:", e?.message ?? e);
  process.exit(1);
});
