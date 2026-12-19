import assert from "node:assert/strict";
import { test } from "node:test";
import { buildFacts, cleanCode, extractJson, validateNarrative, validateResult } from "../lib/pipeline";
import { judgeClaim, parseClaims, parseChecks } from "../lib/claims";
import { buildCheckProgram, buildPythonProgram } from "../lib/pyexec";
import type { AnalysisResult } from "../lib/types";

const factsInput: AnalysisResult = {
  headline: { label: "Total Amount", value: 411_292_350, format: "currency" },
  kpis: [{ label: "Rows summed", value: 2249, format: "number" }],
  source_rows: [0, 1, 2],
  assumptions: [],
};

test("validateResult normalises a minimal model result", () => {
  const { result, error } = validateResult({ headline: { label: "Total", value: 10, format: "currency" } }, 100);
  assert.equal(error, undefined);
  assert.deepEqual(result?.kpis, []);
  assert.deepEqual(result?.source_rows, []);
  assert.equal(result?.headline.value, 10);
});

test("validateResult rejects a contract violation instead of trusting execution", () => {
  const missingHeadline = validateResult({ kpis: [] }, 100);
  assert.ok(missingHeadline.error);
  const badValue = validateResult({ headline: { label: "x", value: { nested: true } } }, 100);
  assert.ok(badValue.error);
});

test("validateResult drops out-of-range source rows and non-finite numbers", () => {
  const { result } = validateResult(
    { headline: { label: "Total", value: 5, format: "number" }, source_rows: [1, 9999, -3, 2.5, "4"], kpis: [{ label: "bad", value: null, format: "number" }] },
    10,
  );
  assert.deepEqual(result?.source_rows, [1, 4]);
  assert.equal(result?.kpis.length, 0);
});

test("narrative validator accepts placeholders and rejects typed digits or symbols", () => {
  const facts = buildFacts(factsInput, "GBP");
  const ok = validateNarrative("The total is [[0]] across [[1]] rows.", facts);
  assert.ok(ok.narrative);
  assert.deepEqual(ok.narrative?.factIds, [0, 1]);

  for (const bad of ["The total is £410m in March 2024.", "The total is 410.", "Total [[0]] = $410.", "Total [[0]] = 10%.", "Total [[9]]."]) {
    assert.equal(validateNarrative(bad, facts).narrative, undefined, `should reject: ${bad}`);
  }
});

test("narrative validator requires at least one placeholder when facts exist", () => {
  const facts = buildFacts(factsInput, "GBP");
  assert.equal(validateNarrative("The total is large.", facts).narrative, undefined);
});

test("extractJson tolerates code fences and surrounding prose", () => {
  assert.deepEqual(extractJson('Here you go:\n```json\n{"a":1}\n```'), { a: 1 });
  assert.throws(() => extractJson("no json here"));
});

test("cleanCode strips fences and leading prose", () => {
  const code = cleanCode("Sure!\n```python\ndef analyze(df):\n    return {}\n```");
  assert.ok(code.startsWith("def analyze(df):"));
});

test("python wrapper targets the right entry point and drops the __row column into the index", () => {
  assert.match(buildPythonProgram("def analyze(df): return {}"), /_result = analyze\(df\)/);
  assert.match(buildCheckProgram("def check_claims(df): return []"), /_result = check_claims\(df\)/);
  assert.match(buildPythonProgram(""), /set_index\("__row", drop=True\)/);
});

test("judgeClaim applies the 0.1% / half-unit tolerance and marks null as unsupported", () => {
  assert.equal(judgeClaim(2249, 2249).verdict, "verified");
  assert.equal(judgeClaim(2249.5, 2249).verdict, "verified");
  assert.equal(judgeClaim(2252, 2249).verdict, "wrong");
  // £410,812,523.75 vs £411,292,350 -> off by 0.117% -> wrong
  assert.equal(judgeClaim(410812523.75, 411292350).verdict, "wrong");
  assert.equal(judgeClaim(411292350, 411292350).verdict, "verified");
  assert.equal(judgeClaim(12, null).verdict, "unsupported");
  const wrong = judgeClaim(411292350, 408005849.81);
  assert.equal(wrong.verdict, "wrong");
  assert.ok(Math.abs((wrong.pct ?? 0) - 0.805) < 0.01);
});

test("parseClaims keeps numeric claims and falls back to regex on malformed output", () => {
  const parsed = parseClaims({ claims: [{ id: 0, text: "spend £410,812,523.75", quantity: "total spend", value: "410812523.75", format: "currency" }] }, "spend £410,812,523.75");
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].value, 410812523.75);
  assert.equal(parsed[0].format, "currency");

  const fallback = parseClaims({}, "Revenue was $1,200,000 and growth 4.2%");
  assert.equal(fallback.length, 2);
  assert.equal(fallback[1].format, "percent");
});

test("parseChecks keeps valid entries and coerces non-numeric computed values to null", () => {
  const checks = parseChecks([
    { id: 0, computed: 411292350, explanation: "sum", source_rows: [1, 2, "x"] },
    { id: 1, computed: "n/a", explanation: "", source_rows: [] },
  ]);
  assert.equal(checks.length, 2);
  assert.equal(checks[0].computed, 411292350);
  assert.deepEqual(checks[0].source_rows, [1, 2]);
  assert.equal(checks[1].computed, null);
});
