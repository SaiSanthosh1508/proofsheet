import { loadPyodide, type PyodideInterface } from "pyodide";
import { RESULT_SENTINEL, buildCheckProgram, buildPythonProgram, parsePythonOutput, rowsPayload } from "./pyexec";
import type { AnalysisResult, ExecResult, PythonRunner, Row } from "./types";

let pyPromise: Promise<PyodideInterface> | null = null;

export async function getNodePyodide(): Promise<PyodideInterface> {
  if (!pyPromise) {
    pyPromise = (async () => {
      const py = await loadPyodide();
      await py.loadPackage("pandas");
      return py;
    })();
  }
  return pyPromise;
}

export function extractPythonError(e: unknown): string {
  const err = e as { message?: string; type?: string };
  const msg = err?.message ?? String(e);
  return msg.length > 1800 ? msg.slice(msg.length - 1800) : msg;
}

export function createNodeRunner(): PythonRunner {
  return runInNode("analyze");
}

export function createNodeCheckRunner(): PythonRunner {
  return runInNode("check_claims");
}

function runInNode(entry: "analyze" | "check_claims"): PythonRunner {
  return async (code: string, rows: Row[]): Promise<ExecResult> => {
    const py = await getNodePyodide();
    try {
      py.globals.set("__PROOFSHEET_ROWS__", rowsPayload(rows));
      py.runPython(entry === "analyze" ? buildPythonProgram(code) : buildCheckProgram(code));
      const out = py.globals.get(RESULT_SENTINEL);
      return { ok: true, result: parsePythonOutput(String(out)) as AnalysisResult };
    } catch (e) {
      return { ok: false, error: extractPythonError(e) };
    }
  };
}

export function readEnvLocal(): Record<string, string> {
  const fs = require("node:fs") as typeof import("node:fs");
  const path = require("node:path") as typeof import("node:path");
  const envPath = path.join(process.cwd(), ".env.local");
  const out: Record<string, string> = {};
  if (!fs.existsSync(envPath)) return out;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m) out[m[1]] = m[2];
  }
  return out;
}
