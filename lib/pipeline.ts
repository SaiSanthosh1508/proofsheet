import { formatValue } from "./format";
import {
  CODE_SYSTEM,
  NARRATE_SYSTEM,
  PLAN_SYSTEM,
  REPAIR_SYSTEM,
  buildCodeUser,
  buildNarrateUser,
  buildPlanUser,
  buildRepairUser,
} from "./prompts";
import type {
  AnalysisResult,
  Answer,
  ChartSpec,
  Dataset,
  ExecResult,
  Fact,
  Kpi,
  MaterialDifference,
  ModelCaller,
  ModelMessage,
  Narrative,
  PipelineProgress,
  Plan,
  PythonRunner,
  ScenarioResult,
  StepLog,
  TableSpec,
  ValueFormat,
} from "./types";

const FORMATS = new Set<ValueFormat>(["currency", "number", "percent", "text"]);

export class PipelineError extends Error {
  steps: StepLog[];
  constructor(message: string, steps: StepLog[]) {
    super(message);
    this.name = "PipelineError";
    this.steps = steps;
  }
}

export function extractJson(text: string): unknown {
  let t = text.trim();
  const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(t);
  if (fence) t = fence[1].trim();
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) throw new Error("No JSON object found in model output");
  return JSON.parse(t.slice(start, end + 1));
}

export function cleanCode(text: string): string {
  let t = text.trim();
  const fence = /```(?:python|py)?\s*([\s\S]*?)```/i.exec(t);
  if (fence) t = fence[1].trim();
  const lines = t.split("\n");
  const startIdx = lines.findIndex((l) => /^\s*(def analyze\s*\(|import |from |#)/.test(l));
  if (startIdx > 0) t = lines.slice(startIdx).join("\n");
  return t.trim();
}

function asFormat(v: unknown, fallback: ValueFormat = "number"): ValueFormat {
  return typeof v === "string" && FORMATS.has(v as ValueFormat) ? (v as ValueFormat) : fallback;
}

function isScalar(v: unknown): v is number | string {
  return typeof v === "number" ? Number.isFinite(v) : typeof v === "string";
}

function parseKpi(raw: unknown, fallbackLabel: string): { kpi?: Kpi; error?: string } {
  if (!raw || typeof raw !== "object") return { error: "headline/kpi is not an object" };
  const o = raw as Record<string, unknown>;
  const label = typeof o.label === "string" && o.label.trim() ? o.label.trim() : fallbackLabel;
  if (!isScalar(o.value)) return { error: `"${label}" has a non-numeric, non-string value` };
  return { kpi: { label, value: o.value as number | string, format: asFormat(o.format, typeof o.value === "number" ? "number" : "text") } };
}

export function validateResult(raw: unknown, rowCount: number): { result?: AnalysisResult; error?: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { error: "analyze(df) must return a dict" };
  const o = raw as Record<string, unknown>;
  const head = parseKpi(o.headline, "Result");
  if (head.error || !head.kpi) return { error: `headline: ${head.error ?? "missing"}` };

  const kpis: Kpi[] = [];
  if (Array.isArray(o.kpis)) {
    for (const item of o.kpis.slice(0, 4)) {
      const parsed = parseKpi(item, "Metric");
      if (parsed.kpi) kpis.push(parsed.kpi);
    }
  }

  let chart: ChartSpec | undefined;
  if (o.chart && typeof o.chart === "object") {
    const c = o.chart as Record<string, unknown>;
    const data = Array.isArray(c.data)
      ? c.data
          .map((d) => {
            const item = d as Record<string, unknown>;
            return { label: String(item?.label ?? "").slice(0, 40), value: typeof item?.value === "number" ? item.value : Number(item?.value) };
          })
          .filter((d) => d.label !== "" && Number.isFinite(d.value))
          .slice(0, 15)
      : [];
    if (data.length >= 1) {
      chart = {
        type: c.type === "line" ? "line" : "bar",
        title: typeof c.title === "string" ? c.title : "",
        x_label: typeof c.x_label === "string" ? c.x_label : "",
        y_label: typeof c.y_label === "string" ? c.y_label : "",
        format: asFormat(c.format, head.kpi.format),
        data,
      };
    }
  }

  let table: TableSpec | undefined;
  if (o.table && typeof o.table === "object") {
    const t = o.table as Record<string, unknown>;
    const columns = Array.isArray(t.columns)
      ? t.columns
          .map((col) => {
            const cc = col as Record<string, unknown>;
            return { key: String(cc?.key ?? ""), label: String(cc?.label ?? cc?.key ?? ""), format: asFormat(cc?.format, "number") };
          })
          .filter((c) => c.key !== "")
          .slice(0, 8)
      : [];
    const rows = Array.isArray(t.rows)
      ? (t.rows.slice(0, 50) as Record<string, string | number>[]).filter((r) => r && typeof r === "object")
      : [];
    if (columns.length > 0 && rows.length > 0) table = { columns, rows };
  }

  const sourceRows = Array.isArray(o.source_rows)
    ? o.source_rows
        .map((n) => Number(n))
        .filter((n) => Number.isInteger(n) && n >= 0 && n < rowCount)
        .slice(0, 400)
    : [];
  const assumptions = Array.isArray(o.assumptions) ? o.assumptions.filter((a): a is string => typeof a === "string").slice(0, 8) : [];
  const notes = typeof o.notes === "string" ? o.notes : undefined;

  return {
    result: {
      headline: head.kpi,
      kpis,
      chart,
      table,
      source_rows: sourceRows,
      assumptions,
      notes,
    },
  };
}

export function buildFacts(result: AnalysisResult, currency: Dataset["currency"]): Fact[] {
  const facts: Fact[] = [];
  const push = (label: string, value: number | string, format: ValueFormat) => {
    const id = facts.length;
    facts.push({ id, label, value, format, formatted: formatValue(value, format, currency) });
  };
  push(result.headline.label, result.headline.value, result.headline.format);
  for (const k of result.kpis) push(k.label, k.value, k.format);
  if (result.chart) {
    const top = [...result.chart.data].sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, 4);
    for (const d of top) push(`${result.chart.title || "Chart"}: ${d.label}`, d.value, result.chart.format);
  }
  if (result.table) {
    const firstRow = result.table.rows[0];
    if (firstRow) {
      for (const col of result.table.columns.slice(0, 4)) {
        const v = firstRow[col.key];
        if (typeof v === "number") push(`${col.label} (top row)`, v, col.format);
      }
    }
  }
  return facts.slice(0, 14);
}

const PLACEHOLDER = /\[\[(\d+)\]\]/g;

export function validateNarrative(text: string, facts: Fact[]): { narrative?: Narrative; error?: string } {
  const t = text.trim();
  if (!t) return { error: "narrative is empty" };
  const ids = new Set(facts.map((f) => f.id));
  const used: number[] = [];
  let bad = false;
  for (const m of t.matchAll(PLACEHOLDER)) {
    const id = Number(m[1]);
    if (!ids.has(id)) bad = true;
    used.push(id);
  }
  const stripped = t.replace(PLACEHOLDER, "");
  if (bad) return { error: "narrative references a fact id that does not exist" };
  if (/\d/.test(stripped)) return { error: "narrative contains a typed digit outside placeholders" };
  if (/[£$€%]/.test(stripped)) return { error: "narrative contains a currency or percent symbol outside placeholders" };
  if (facts.length > 0 && used.length === 0) return { error: "narrative does not reference any computed fact" };
  if (used.length > 8) return { error: "narrative uses too many placeholders" };
  return { narrative: { text: t, factIds: [...new Set(used)], grounded: true } };
}

function fallbackNarrative(facts: Fact[]): Narrative {
  if (facts.length === 0) return { text: "No computed result is available.", factIds: [], grounded: false };
  const head = facts[0];
  const extra = facts[1];
  const text = extra ? `${head.label}: [[0]]. ${extra.label}: [[1]].` : `${head.label}: [[0]].`;
  const used = extra ? [0, 1] : [0];
  return { text, factIds: used, grounded: false };
}

function parsePlan(raw: unknown, question: string): Plan {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const arr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  return {
    restated_question: typeof o.restated_question === "string" && o.restated_question.trim() ? o.restated_question : question,
    metric: typeof o.metric === "string" ? o.metric : "",
    group_by: arr(o.group_by),
    filters: arr(o.filters),
    time_range: typeof o.time_range === "string" ? o.time_range : "",
    assumptions: arr(o.assumptions),
    data_quality_notes: arr(o.data_quality_notes),
  };
}

function logStep(step: StepLog["step"], attempt: number, resp: { servedModel: string; latencyMs: number; promptTokens: number; completionTokens: number; costUsd: number }, ok: boolean): StepLog {
  return {
    step,
    attempt,
    model: resp.servedModel,
    latencyMs: resp.latencyMs,
    promptTokens: resp.promptTokens,
    completionTokens: resp.completionTokens,
    costUsd: resp.costUsd,
    ok,
  };
}

export interface PipelineDeps {
  callModel: ModelCaller;
  runPython: PythonRunner;
  onProgress?: (p: PipelineProgress) => void;
}

/** Always validate the returned object — execution success does not imply the output contract was met. */
function checkExec(exec: ExecResult, rowCount: number): { result?: AnalysisResult; error?: string } {
  if (!exec.ok) return { error: exec.error ?? "Execution failed" };
  if (exec.result === undefined) return { error: "analyze(df) returned no result" };
  const validated = validateResult(exec.result, rowCount);
  return validated.result ? validated : { error: `Output contract violation: ${validated.error}` };
}

export async function runPipeline(dataset: Dataset, question: string, deps: PipelineDeps): Promise<Answer> {
  const t0 = Date.now();
  const steps: StepLog[] = [];
  const emit = (p: PipelineProgress) => deps.onProgress?.(p);

  emit({ step: "plan", status: "start" });
  let planResp;
  try {
    planResp = await deps.callModel(
      [
        { role: "system", content: PLAN_SYSTEM },
        { role: "user", content: buildPlanUser(question, dataset) },
      ],
      { temperature: 0.1, maxTokens: 900 },
    );
  } catch (e) {
    const log = logStep("plan", 1, emptyResp(), false);
    steps.push(log);
    emit({ step: "plan", status: "error", detail: String(e) });
    throw new PipelineError(`Planning call failed: ${(e as Error).message}`, steps);
  }
  const plan = parsePlan(safeJson(planResp.content), question);
  steps.push(logStep("plan", 1, planResp, true));
  emit({ step: "plan", status: "ok", log: steps[steps.length - 1] });

  emit({ step: "code", status: "start" });
  const codeMessages: ModelMessage[] = [
    { role: "system", content: CODE_SYSTEM },
    { role: "user", content: buildCodeUser(question, dataset, plan) },
  ];
  let codeResp = await deps.callModel(codeMessages, { temperature: 0.1, maxTokens: 6000 });
  let code = cleanCode(codeResp.content);
  steps.push(logStep("code", 1, codeResp, true));
  emit({ step: "code", status: "ok", log: steps[steps.length - 1] });

  emit({ step: "execute", status: "start" });
  let exec = await deps.runPython(code, dataset.rows);
  let validated = checkExec(exec, dataset.rows.length);
  let errorMsg = validated.error;

  let attempts = 0;
  while (!validated.result && attempts < 2) {
    attempts++;
    emit({ step: "repair", status: "retry", detail: errorMsg?.slice(0, 300) });
    const repairMessages: ModelMessage[] = [
      { role: "system", content: REPAIR_SYSTEM },
      { role: "user", content: buildRepairUser(question, dataset, plan, code, errorMsg ?? "Unknown error") },
    ];
    let repairResp;
    try {
      repairResp = await deps.callModel(repairMessages, { temperature: 0.1, maxTokens: 6000 });
    } catch (e) {
      steps.push(logStep("repair", attempts, emptyResp(), false));
      break;
    }
    code = cleanCode(repairResp.content);
    exec = await deps.runPython(code, dataset.rows);
    validated = checkExec(exec, dataset.rows.length);
    errorMsg = validated.error;
    steps.push(logStep("repair", attempts, repairResp, Boolean(validated.result)));
    emit({ step: "repair", status: validated.result ? "ok" : "retry", detail: validated.result ? undefined : errorMsg?.slice(0, 300), log: steps[steps.length - 1] });
  }

  if (!validated.result) {
    emit({ step: "execute", status: "error", detail: errorMsg });
    throw new PipelineError(`The analysis could not be executed after ${attempts} repair attempt${attempts === 1 ? "" : "s"}: ${errorMsg?.slice(0, 400)}`, steps);
  }
  emit({ step: "execute", status: "ok" });
  emit({ step: "verify", status: "ok", detail: `${validated.result.source_rows.length} source rows traced` });

  const recordedResult = validated.result;

  let dedupedResult: AnalysisResult | undefined;
  let materialDifference: MaterialDifference | undefined;
  if (dataset.duplicateRowCount > 0) {
    emit({ step: "scenario", status: "start" });
    const dedupExec = await deps.runPython(code, dataset.dedupedRows);
    const dedupValidated = checkExec(dedupExec, dataset.dedupedRows.length);
    if (dedupValidated.result) {
      const rec = recordedResult.headline.value;
      const ded = dedupValidated.result.headline.value;
      if (typeof rec === "number" && typeof ded === "number" && Math.abs(rec - ded) > 1e-9) {
        const delta = rec - ded;
        const pct = Math.abs(ded) > 1e-12 ? (delta / Math.abs(ded)) * 100 : 100;
        const isCount = recordedResult.headline.format === "number";
        if (Math.abs(pct) >= 0.5 || (isCount && Math.abs(delta) >= 1)) {
          dedupedResult = dedupValidated.result;
          materialDifference = { delta, pct, recordedHeadline: rec, dedupedHeadline: ded };
        }
      }
      emit({ step: "scenario", status: "ok", detail: materialDifference ? `Duplicates move the headline by ${materialDifference.pct.toFixed(1)}%` : "Duplicates do not materially change the headline" });
    } else {
      emit({ step: "scenario", status: "ok", detail: "De-duplicated scenario could not be evaluated" });
    }
  }

  const narrate = async (result: AnalysisResult, label: "recorded" | "deduped"): Promise<ScenarioResult> => {
    const facts = buildFacts(result, dataset.currency);
    let narrative: Narrative | undefined;
    const userMsg = buildNarrateUser(question, facts, dataset.flags, [...plan.assumptions, ...result.assumptions], label);
    let attempt = 0;
    let lastError = "";
    while (!narrative && attempt < 2) {
      attempt++;
      const msgs: ModelMessage[] = [
        { role: "system", content: NARRATE_SYSTEM },
        {
          role: "user",
          content:
            attempt === 1
              ? userMsg
              : `${userMsg}\n\nYour previous answer was rejected: ${lastError}. This usually means you typed a year or date such as "March 2024". Remove ALL digits outside [[id]] placeholders (say "that month" instead of naming the year) and do not use currency or percent symbols outside placeholders.`,
        },
      ];
      let resp;
      try {
        resp = await deps.callModel(msgs, { temperature: 0.1, maxTokens: 800 });
      } catch (e) {
        steps.push(logStep("narrate", attempt, emptyResp(), false));
        lastError = (e as Error).message;
        break;
      }
      const parsed = safeJson(resp.content) as { text?: unknown } | null;
      const candidate = typeof parsed?.text === "string" ? parsed.text : "";
      const checked = validateNarrative(candidate, facts);
      steps.push({ ...logStep("narrate", attempt, resp, Boolean(checked.narrative)), scenario: label });
      emit({ step: "narrate", status: checked.narrative ? "ok" : "retry", log: steps[steps.length - 1] });
      if (checked.narrative) {
        narrative = checked.narrative;
      } else {
        lastError = checked.error ?? "invalid";
        if (attempt >= 2) break;
      }
    }
    if (!narrative) {
      narrative = fallbackNarrative(facts);
    }
    void label;
    return { result, facts, narrative, sourceRows: result.source_rows };
  };

  emit({ step: "narrate", status: "start" });
  const recorded = await narrate(recordedResult, "recorded");
  let deduped: ScenarioResult | undefined;
  if (dedupedResult) deduped = await narrate(dedupedResult, "deduped");
  emit({ step: "done", status: "ok" });

  return {
    question,
    plan,
    code,
    codeAttempts: 1 + attempts,
    scenarios: { recorded, deduped },
    materialDifference,
    steps,
    totalMs: Date.now() - t0,
    generatedAt: new Date().toISOString(),
  };
}

function safeJson(text: string): unknown {
  try {
    return extractJson(text);
  } catch {
    return {};
  }
}

function emptyResp() {
  return { servedModel: "—", latencyMs: 0, promptTokens: 0, completionTokens: 0, costUsd: 0 };
}
