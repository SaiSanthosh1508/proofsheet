import { formatValue } from "./format";
import type {
  AuditResult,
  AuditedClaim,
  ClaimVerdict,
  Dataset,
  ExecResult,
  ModelCaller,
  ModelMessage,
  PythonRunner,
  Row,
  StepLog,
  ValueFormat,
} from "./types";
import { extractJson } from "./pipeline";

const FORMATS = new Set<ValueFormat>(["currency", "number", "percent", "text"]);

export const CLAIMS_SYSTEM = `You are the claim-extraction stage of ProofSheet Audit. You receive a dataset profile and an AI-generated answer about that dataset.
Extract EVERY quantitative claim in the answer (totals, subtotals, averages, counts, percentages, largest/smallest values, differences) as a list.
Rules:
- Copy the claim's exact wording snippet in "text" (short, <=140 chars).
- "value" must be the numeric value exactly as stated, normalized: strip currency symbols, thousands separators and percent signs. For percentages use percentage points (12.5% -> 12.5). Negative numbers keep their sign.
- "format" is one of: currency, number, percent, text.
- "quantity" is a short plain-language description of what is being claimed (e.g. "total Amount across all rows", "average Amount per row").
- Ignore years/dates, row numbers that are just references, and list numbering. Include counts (e.g. "2,249 rows").
- If the answer contains no quantitative claims, return {"claims": []}.
Return STRICT JSON only: {"claims": [{"id": 0, "text": "...", "quantity": "...", "value": 123, "format": "currency"}]}`;

export function buildClaimsUser(dataset: Dataset, answerText: string): string {
  return `DATASET PROFILE
${dataset.promptProfile}

AI ANSWER TO AUDIT
${answerText}`;
}

export const CHECK_SYSTEM = `You are the verification stage of ProofSheet Audit. You receive a dataset profile, a list of numeric claims from an AI answer, and must recompute each claim from the dataframe.
Return ONLY valid Python code defining check_claims(df). No markdown fences, no prose, no print statements.

ENVIRONMENT
- Python 3.14 with pandas, numpy and the standard library. No other packages. Never import os, sys, subprocess, socket or requests.
- df has EXACTLY the columns in the profile. df.index holds the original row number (0-based data row index). There is NO "__row" column — use df.index (e.g. df.duplicated() compares only the real data columns).
- Do NOT modify df in place. Do NOT drop duplicate rows yourself — the app re-runs check_claims() on a de-duplicated copy separately. Compute on the dataframe exactly as given.
- Treat empty strings and placeholders such as "Not set", "N/A", "-" as missing. Use pd.to_numeric(..., errors="coerce") and pd.to_datetime(..., errors="coerce"); for slash dates use dayfirst=True only when the profile says DD/MM/YYYY (day first).
- Return native Python types (float, int, str, list, dict); never NaN/Infinity (use None).

RETURN CONTRACT — check_claims(df) must return a list with one dict per claim id:
[
  {"id": 0, "computed": <number or None>, "explanation": "<how it was computed, <=200 chars>", "source_rows": [<int df.index values, cap 200>]},
  ...
]
Rules:
- "computed" is the value the data actually supports for that claim. If the claim cannot be computed from this dataset (e.g. an external fact, a forecast, or a quantity with no matching column), return None and say why in explanation.
- Compute over ALL rows unless the claim explicitly states a filter (a date range, a category, a threshold). Do not silently narrow by date just because the file is named after a month; if a claim says "the file totals X", sum every row.
- Match the claim's basis: totals include negative amounts unless the claim says otherwise; percentages are in percentage points; counts are numbers of rows.
- source_rows are the rows behind the computed value (for aggregates, the rows aggregated; cap at 200).
- Be precise; do not round excessively.`;

export function buildCheckUser(dataset: Dataset, claims: { id: number; text: string; quantity: string; value: number; format: string }[]): string {
  return `DATASET PROFILE
${dataset.promptProfile}

CLAIMS TO VERIFY
${JSON.stringify(claims, null, 2)}

Write check_claims(df) now.`;
}

export const CHECK_REPAIR_SYSTEM = `You are the repair stage of ProofSheet Audit. The previous check_claims(df) code failed to execute or violated its contract.
Return ONLY the complete corrected Python code defining check_claims(df). No markdown fences, no explanations. Keep the same environment rules and return contract (a list with one dict per claim id: id, computed, explanation, source_rows).`;

export function buildCheckRepairUser(dataset: Dataset, claims: { id: number; text: string; quantity: string; value: number; format: string }[], code: string, error: string): string {
  return `DATASET PROFILE
${dataset.promptProfile}

CLAIMS TO VERIFY
${JSON.stringify(claims)}

PREVIOUS CODE
${code}

ERROR
${error.slice(0, 1600)}

Return the complete corrected check_claims(df) code only.`;
}

interface RawClaim {
  id: number;
  text: string;
  quantity: string;
  value: number;
  format: ValueFormat;
}

export function parseClaims(raw: unknown, answerText: string): RawClaim[] {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const arr = Array.isArray(o.claims) ? o.claims : [];
  const out: RawClaim[] = [];
  arr.forEach((item, i) => {
    if (!item || typeof item !== "object") return;
    const c = item as Record<string, unknown>;
    const value = typeof c.value === "number" ? c.value : Number(String(c.value ?? "").replace(/[^0-9.-]/g, ""));
    if (!Number.isFinite(value)) return;
    const text = typeof c.text === "string" && c.text.trim() ? c.text.trim().slice(0, 180) : `Claim ${i + 1}`;
    const quantity = typeof c.quantity === "string" && c.quantity.trim() ? c.quantity.trim() : text;
    const format: ValueFormat = typeof c.format === "string" && FORMATS.has(c.format as ValueFormat) ? (c.format as ValueFormat) : "number";
    out.push({ id: out.length, text, quantity, value, format });
  });
  if (out.length === 0) {
    // Deterministic fallback: pull the first few numbers straight from the text.
    const matches = [...answerText.matchAll(/(?:£|\$|€)?-?\d[\d,]*(?:\.\d+)?%?/g)].slice(0, 6);
    for (const m of matches) {
      const rawTok = m[0];
      const isPct = rawTok.endsWith("%");
      const num = Number(rawTok.replace(/[£$€,%]/g, ""));
      if (!Number.isFinite(num)) continue;
      out.push({ id: out.length, text: rawTok, quantity: rawTok, value: num, format: isPct ? "percent" : /[£$€]/.test(rawTok) ? "currency" : "number" });
    }
  }
  return out;
}

interface CheckEntry {
  id: number;
  computed: number | null;
  explanation: string;
  source_rows: number[];
}

export function parseChecks(raw: unknown): CheckEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: CheckEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const id = Number(o.id);
    if (!Number.isInteger(id)) continue;
    const computed = typeof o.computed === "number" && Number.isFinite(o.computed) ? o.computed : o.computed === null || o.computed === undefined ? null : Number(o.computed);
    const rows = Array.isArray(o.source_rows) ? o.source_rows.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 0).slice(0, 200) : [];
    out.push({
      id,
      computed: typeof computed === "number" && Number.isFinite(computed) ? computed : null,
      explanation: typeof o.explanation === "string" ? o.explanation.slice(0, 260) : "",
      source_rows: rows,
    });
  }
  return out;
}

export interface AuditDeps {
  callModel: ModelCaller;
  runPython: PythonRunner;
  runCheckPython: PythonRunner;
  onProgress?: (p: { step: string; status: "start" | "ok" | "retry" | "error"; detail?: string; log?: StepLog }) => void;
}

function emptyResp() {
  return { servedModel: "—", latencyMs: 0, promptTokens: 0, completionTokens: 0, costUsd: 0 };
}

function logStep(step: StepLog["step"], attempt: number, resp: { servedModel: string; latencyMs: number; promptTokens: number; completionTokens: number; costUsd: number }, ok: boolean): StepLog {
  return { step, attempt, model: resp.servedModel, latencyMs: resp.latencyMs, promptTokens: resp.promptTokens, completionTokens: resp.completionTokens, costUsd: resp.costUsd, ok };
}

export function judgeClaim(claimed: number, computed: number | null): { verdict: ClaimVerdict; delta: number | null; pct: number | null } {
  if (computed === null) return { verdict: "unsupported", delta: null, pct: null };
  const delta = claimed - computed;
  const pct = Math.abs(computed) > 1e-12 ? (delta / Math.abs(computed)) * 100 : delta === 0 ? 0 : 100;
  // Verified within half a unit or 0.1% of the computed value — tight enough that a £480k miss on a £411M total fails.
  const tol = Math.max(0.5, Math.abs(computed) * 0.001);
  return { verdict: Math.abs(delta) <= tol ? "verified" : "wrong", delta, pct };
}

export async function auditAnswer(dataset: Dataset, answerText: string, deps: AuditDeps): Promise<AuditResult> {
  const t0 = Date.now();
  const steps: StepLog[] = [];
  const emit = (p: { step: string; status: "start" | "ok" | "retry" | "error"; detail?: string; log?: StepLog }) => deps.onProgress?.(p);

  emit({ step: "claims", status: "start" });
  const claimsResp = await deps.callModel(
    [
      { role: "system", content: CLAIMS_SYSTEM },
      { role: "user", content: buildClaimsUser(dataset, answerText) },
    ],
    { temperature: 0.1, maxTokens: 2500 },
  );
  steps.push(logStep("claims", 1, claimsResp, true));
  const rawClaims = parseClaims(safeJson(claimsResp.content), answerText);
  emit({ step: "claims", status: "ok", log: steps[steps.length - 1], detail: `${rawClaims.length} claim${rawClaims.length === 1 ? "" : "s"} found` });

  if (rawClaims.length === 0) {
    return {
      answerText,
      claims: [],
      counts: { verified: 0, wrong: 0, unsupported: 0 },
      verdictText: "No numeric claims were found in that answer. Paste an answer that states numbers about the file.",
      code: "",
      steps,
      totalMs: Date.now() - t0,
      generatedAt: new Date().toISOString(),
    };
  }

  emit({ step: "check", status: "start" });
  let codeResp = await deps.callModel(
    [
      { role: "system", content: CHECK_SYSTEM },
      { role: "user", content: buildCheckUser(dataset, rawClaims) },
    ],
    { temperature: 0.1, maxTokens: 8000 },
  );
  let code = cleanCodeLoose(codeResp.content);
  steps.push(logStep("check", 1, codeResp, true));
  emit({ step: "check", status: "ok", log: steps[steps.length - 1] });

  let exec = await deps.runCheckPython(code, dataset.rows);
  let checks = exec.ok ? parseChecks(exec.result) : [];
  let errorMsg = exec.ok ? (checks.length === 0 ? "check_claims(df) returned no valid entries" : "") : exec.error ?? "Execution failed";
  let attempts = 0;
  while ((!exec.ok || checks.length === 0) && attempts < 2) {
    attempts++;
    emit({ step: "repair", status: "retry", detail: errorMsg.slice(0, 240) });
    try {
      const repairResp = await deps.callModel(
        [
          { role: "system", content: CHECK_REPAIR_SYSTEM },
          { role: "user", content: buildCheckRepairUser(dataset, rawClaims, code, errorMsg) },
        ],
        { temperature: 0.1, maxTokens: 8000 },
      );
      code = cleanCodeLoose(repairResp.content);
      exec = await deps.runCheckPython(code, dataset.rows);
      checks = exec.ok ? parseChecks(exec.result) : [];
      errorMsg = exec.ok ? (checks.length === 0 ? "check_claims(df) returned no valid entries" : "") : exec.error ?? "Execution failed";
      const log = logStep("repair", attempts, repairResp, exec.ok && checks.length > 0);
      steps.push(log);
      emit({ step: "repair", status: exec.ok && checks.length > 0 ? "ok" : "retry", detail: errorMsg || undefined, log });
    } catch (e) {
      steps.push(logStep("repair", attempts, emptyResp(), false));
      errorMsg = (e as Error).message;
      break;
    }
  }
  if (!exec.ok || checks.length === 0) {
    emit({ step: "check", status: "error", detail: errorMsg });
    throw new Error(`Could not verify the claims after ${attempts} repair attempt${attempts === 1 ? "" : "s"}: ${errorMsg.slice(0, 300)}`);
  }
  emit({ step: "check", status: "ok", detail: `${checks.length} claim${checks.length === 1 ? "" : "s"} recomputed locally` });

  // Optional: same check code on the de-duplicated file, so we can show what duplicates do to a wrong claim.
  let dedupChecks: CheckEntry[] = [];
  if (dataset.duplicateRowCount > 0) {
    const dedupExec = await deps.runCheckPython(code, dataset.dedupedRows);
    if (dedupExec.ok) dedupChecks = parseChecks(dedupExec.result);
  }
  const dedupById = new Map(dedupChecks.map((c) => [c.id, c]));

  const checkById = new Map(checks.map((c) => [c.id, c]));
  const claims: AuditedClaim[] = rawClaims.map((rc) => {
    const ck = checkById.get(rc.id);
    const computed = ck?.computed ?? null;
    const { verdict, delta, pct } = judgeClaim(rc.value, computed);
    const ded = dedupById.get(rc.id)?.computed ?? null;
    return {
      id: rc.id,
      text: rc.text,
      claimed: rc.value,
      claimedFormatted: formatValue(rc.value, rc.format, dataset.currency),
      format: rc.format,
      verdict,
      computed,
      computedFormatted: computed !== null ? formatValue(computed, rc.format, dataset.currency) : "—",
      dedupedComputed: ded !== null && computed !== null && Math.abs(ded - computed) > 1e-9 ? ded : null,
      delta,
      pct,
      explanation: ck?.explanation || (verdict === "unsupported" ? "This claim could not be computed from the dataset." : ""),
      sourceRows: ck?.source_rows ?? [],
    };
  });

  const counts = {
    verified: claims.filter((c) => c.verdict === "verified").length,
    wrong: claims.filter((c) => c.verdict === "wrong").length,
    unsupported: claims.filter((c) => c.verdict === "unsupported").length,
  };

  const verdictText = buildVerdict(claims, counts, dataset);

  emit({ step: "verdict", status: "ok" });
  emit({ step: "done", status: "ok" });

  return {
    answerText,
    claims,
    counts,
    verdictText,
    code,
    steps,
    totalMs: Date.now() - t0,
    generatedAt: new Date().toISOString(),
  };
}

function buildVerdict(claims: AuditedClaim[], counts: { verified: number; wrong: number; unsupported: number }, dataset: Dataset): string {
  const total = claims.length;
  if (total === 0) return "No numeric claims were found in that answer.";
  const parts: string[] = [];
  if (counts.wrong === 0 && counts.unsupported === 0) {
    parts.push(`All ${total} numeric claim${total === 1 ? "" : "s"} check${total === 1 ? "s" : ""} out against the file.`);
  } else {
    const bits: string[] = [];
    if (counts.wrong > 0) bits.push(`${counts.wrong} wrong`);
    if (counts.unsupported > 0) bits.push(`${counts.unsupported} unsupported`);
    parts.push(`${counts.wrong + counts.unsupported} of ${total} numeric claim${total === 1 ? "" : "s"} ${counts.wrong + counts.unsupported === 1 ? "does" : "do"} not hold up: ${bits.join(", ")}.`);
  }
  const worst = claims.filter((c) => c.verdict === "wrong").sort((a, b) => Math.abs(b.delta ?? 0) - Math.abs(a.delta ?? 0))[0];
  if (worst) {
    const dir = (worst.delta ?? 0) >= 0 ? "overstates" : "understates";
    const pctText = worst.pct !== null ? ` (${Math.abs(worst.pct).toFixed(2)}%)` : "";
    parts.push(`The biggest miss: the answer says ${worst.claimedFormatted}, but the file computes ${worst.computedFormatted} — it ${dir} the figure by ${formatValue(Math.abs(worst.delta ?? 0), worst.format, dataset.currency)}${pctText}.`);
    if (worst.dedupedComputed !== null) {
      parts.push(`On the de-duplicated file the same check gives ${formatValue(worst.dedupedComputed, worst.format, dataset.currency)}.`);
    }
  }
  const unsupported = claims.find((c) => c.verdict === "unsupported");
  if (unsupported) parts.push(`Unsupported claim: “${unsupported.text.slice(0, 90)}” cannot be derived from this file.`);
  return parts.join(" ");
}

function safeJson(text: string): unknown {
  try {
    return extractJson(text);
  } catch {
    return {};
  }
}

function cleanCodeLoose(text: string): string {
  let t = text.trim();
  const fence = /```(?:python|py)?\s*([\s\S]*?)```/i.exec(t);
  if (fence) t = fence[1].trim();
  const lines = t.split("\n");
  const startIdx = lines.findIndex((l) => /^\s*(def check_claims\s*\(|import |from |#)/.test(l));
  if (startIdx > 0) t = lines.slice(startIdx).join("\n");
  return t.trim();
}
