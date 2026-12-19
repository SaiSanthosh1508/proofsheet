import type { Dataset, Fact, Flag, Plan, ValueFormat } from "./types";

export const PLAN_SYSTEM = `You are the planning stage of ProofSheet, an audit-grade spreadsheet analysis tool.
Given a dataset profile and a user question, produce a concise, unambiguous analysis plan.
Rules:
- Use ONLY exact column names from the profile.
- Never invent numbers, facts or column names.
- Do not decide to drop duplicates or fix data yourself; the app handles data-quality scenarios separately. Just note what matters.
- If the question is ambiguous, state the most reasonable interpretation in assumptions.
Return STRICT JSON only (no markdown, no prose) with exactly this shape:
{"restated_question": string, "metric": string, "group_by": string[], "filters": string[], "time_range": string, "assumptions": string[], "data_quality_notes": string[]}`;

export function buildPlanUser(question: string, dataset: Dataset): string {
  return `DATASET PROFILE
${dataset.promptProfile}

QUESTION
${question}`;
}

export const CODE_SYSTEM = `You are the code stage of ProofSheet, an audit-grade data analysis tool.
Write Python that answers the question from the dataframe. Return ONLY valid Python code defining a function analyze(df). No markdown fences, no prose, no print statements.

ENVIRONMENT
- Python 3.14 with pandas, numpy and the standard library (json, math, re, datetime, statistics). No other packages. Never import os, sys, subprocess, socket or requests. No file or network access.
- df is a pandas DataFrame with EXACTLY the columns in the profile (names are case- and space-sensitive). df.index holds the original row number (0-based data row index). There is NO "__row" column — use df.index (e.g. df.duplicated() compares only the real data columns).
- Do NOT modify df in place (work on copies/series). Do NOT drop duplicate rows yourself: the app re-runs analyze() on a de-duplicated copy automatically, so analyze the dataframe exactly as given.
- Treat empty strings and placeholder text such as "Not set", "N/A", "-" as missing (NaN). Convert with pd.to_numeric(..., errors="coerce") and pd.to_datetime(..., errors="coerce"). For slash dates use dayfirst=True only when the profile says DD/MM/YYYY (day first).
- Return native Python types (float, int, str, list, dict) — wrap numpy scalars with float()/int(). Never return NaN/Infinity (use None).
- Values are raw numbers; the app formats them. "percent" values are in percentage points (12.5 means 12.5%). For averages of currency amounts use "currency"; for counts use "number".

RETURN CONTRACT — analyze(df) must return a dict:
{
  "headline": {"label": str, "value": number|str, "format": "currency"|"number"|"percent"|"text"},
  "kpis": [{"label": str, "value": number|str, "format": ...}],            # 1-4 supporting facts (optional list, may be empty)
  "chart": {"type": "bar"|"line", "title": str, "x_label": str, "y_label": str, "format": ..., "data": [{"label": str, "value": number}]},   # OPTIONAL; at most 15 points
  "table": {"columns": [{"key": str, "label": str, "format": ...}], "rows": [{key: value}]},   # OPTIONAL; at most 50 rows
  "source_rows": [int],        # df.index values of the rows that directly contributed to the headline (cap 400)
  "assumptions": [str],        # short plain-language notes about definitions/filters used
  "notes": str                 # optional
}

QUALITY RULES
- Answer the question that was asked, directly. Headline is the single most important number (or short text if the question is not numeric).
- Do NOT compute duplicate-row impacts or duplicate amounts yourself. The app re-runs your analyze() on a de-duplicated copy and reports that difference. Never add a table row or KPI about duplicate rows.
- Charts must add insight. For a whole-file total, either omit the chart or show a meaningful breakdown (e.g. top categories by the metric) — never a trivial two-bar positive-vs-negative chart. Group-by answers: sort descending by the metric; chart shows the top 10 groups (fold the rest into "Other" only if necessary).
- Tables are optional: 3-8 rows of genuinely useful supporting context (e.g. top contributors), never a restatement of the headline.
- Use clear human labels for chart categories (strings, truncated to 32 chars).
- Compute percentages as part of the whole, multiplied by 100.
- source_rows should be the actual rows behind the headline (for an aggregate, the filtered rows it aggregates; cap at 400). Use int(i) for each.
- If the data cannot answer the question, return a "text" headline that says so plainly instead of guessing.
- Keep the code focused (roughly 15-50 lines), readable, and deterministic.`;

export function buildCodeUser(question: string, dataset: Dataset, plan: Plan): string {
  return `DATASET PROFILE
${dataset.promptProfile}

ANALYSIS PLAN
${JSON.stringify(plan, null, 2)}

QUESTION
${question}

Write analyze(df) now.`.replace("DATASET PROFILE", "DATASET PROFILE");
}

export const REPAIR_SYSTEM = `You are the repair stage of ProofSheet. The previous analyze(df) code failed to execute or violated the output contract.
Return ONLY the complete corrected Python code defining analyze(df). No markdown fences, no explanations. Keep the same environment rules and return contract. Fix the root cause, do not work around it with fake values.`;

export function buildRepairUser(question: string, dataset: Dataset, plan: Plan, code: string, error: string): string {
  return `DATASET PROFILE
${dataset.promptProfile}

ANALYSIS PLAN
${JSON.stringify(plan)}

QUESTION
${question}

PREVIOUS CODE
${code}

ERROR
${error.slice(0, 1800)}

Return the complete corrected analyze(df) code only.`;
}

export const NARRATE_SYSTEM = `You write the final answer shown to a user of ProofSheet, an audit-grade spreadsheet analysis tool.
You receive the question, verified computed facts (each with an id and formatted value), and data-quality notes.

RULES
- Write 2-3 short sentences. Direct answer first. Plain, confident, specific.
- EVERY number, amount, percentage or count MUST be written as a placeholder [[id]] that refers to a fact id.
- NEVER type digits anywhere else — not years, dates, quarters, row counts, or phrases like "top 3". For example write "in that month", NOT "in March 2024"; write "the largest group", NOT "the top 3".
- Never write currency symbols, percent signs, or number words tied to a specific value outside placeholders.
- Use each fact at most twice. Do not invent causes, comparisons or recommendations that are not in the facts.
- No markdown, bullets, headings or emoji.
- If a data-quality note is relevant, add a brief caveat in words (no digits). Otherwise omit caveats.
- Respect the SCENARIO line: if it says de-duplicated, exact duplicate rows have already been removed — never claim duplicates are still present.

Return STRICT JSON only: {"text": "..."}`;

export function buildNarrateUser(question: string, facts: Fact[], flags: Flag[], assumptions: string[], basis: "recorded" | "deduped" = "recorded"): string {
  const factLines = facts.map((f) => `[[${f.id}]] = ${f.formatted}  (${f.label})`).join("\n");
  const relevantFlags = basis === "deduped" ? flags.filter((f) => f.severity === "material" && f.kind !== "duplicates") : flags.filter((f) => f.severity === "material");
  const notes = relevantFlags.map((f) => f.title);
  const relevantAssumptions = basis === "deduped" ? assumptions.filter((a) => !/duplicat/i.test(a)) : assumptions;
  const assumptionsLine = relevantAssumptions.length > 0 ? relevantAssumptions.join("; ") : "none";
  const scenarioLine =
    basis === "deduped"
      ? "de-duplicated (exact duplicate rows have been removed from the data used for these facts)"
      : "recorded (all rows exactly as in the file)";
  return `QUESTION
${question}

SCENARIO
${scenarioLine}

FACTS (use placeholders exactly like [[0]])
${factLines}

DATA-QUALITY NOTES
${notes.length > 0 ? notes.join(" | ") : "none"}

PLAN ASSUMPTIONS
${assumptionsLine}

Write the answer JSON now.`;
}

export const FORMATS: ValueFormat[] = ["currency", "number", "percent", "text"];
