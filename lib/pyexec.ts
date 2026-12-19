import type { Row } from "./types";

export const RESULT_SENTINEL = "__PROOFSHEET_OUT__";

export function buildPythonProgram(code: string): string {
  return wrapProgram(code, "analyze");
}

/** Wrapper for Audit mode: the generated code defines check_claims(df) returning a list. */
export function buildCheckProgram(code: string): string {
  return wrapProgram(code, "check_claims");
}

function wrapProgram(code: string, entry: "analyze" | "check_claims"): string {
  return `import json, math, re, datetime
import pandas as pd, numpy as np

_rows = json.loads(__PROOFSHEET_ROWS__)
df = pd.DataFrame(_rows)
if "__row" in df.columns:
    df = df.set_index("__row", drop=True)
${entry} = None

${code}

def _clean(o):
    if isinstance(o, dict):
        return {str(k): _clean(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [_clean(v) for v in o]
    if isinstance(o, (np.bool_, bool)):
        return bool(o)
    if isinstance(o, (np.integer,)):
        return int(o)
    if isinstance(o, (np.floating, float)):
        f = float(o)
        return None if (math.isnan(f) or math.isinf(f)) else f
    if o is None or isinstance(o, (str, int)):
        return o
    return str(o)

_result = ${entry}(df)
${RESULT_SENTINEL} = json.dumps(_clean(_result), ensure_ascii=False)
`;
}

export function parsePythonOutput(raw: string): unknown {
  const text = raw.trim();
  return JSON.parse(text);
}

export function rowsPayload(rows: Row[]): string {
  return JSON.stringify(rows);
}
