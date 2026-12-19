"use client";

import type { PyodideInterface } from "pyodide";
import { RESULT_SENTINEL, buildCheckProgram, buildPythonProgram, parsePythonOutput, rowsPayload } from "./pyexec";
import type { AnalysisResult, ExecResult, PythonRunner, Row } from "./types";

declare global {
  interface Window {
    loadPyodide?: (opts: { indexURL: string }) => Promise<PyodideInterface>;
  }
}

let pyPromise: Promise<PyodideInterface> | null = null;
let statusListener: ((status: "loading" | "ready" | "error", detail?: string) => void) | null = null;

export function onEngineStatus(listener: (status: "loading" | "ready" | "error", detail?: string) => void): void {
  statusListener = listener;
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-proofsheet="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === "1") return resolve();
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Pyodide runtime")));
      return;
    }
    const s = document.createElement("script");
    s.src = src;
    s.dataset.proofsheet = src;
    s.onload = () => {
      s.dataset.loaded = "1";
      resolve();
    };
    s.onerror = () => reject(new Error("Failed to load Pyodide runtime"));
    document.head.appendChild(s);
  });
}

export function getBrowserEngine(): Promise<PyodideInterface> {
  if (!pyPromise) {
    statusListener?.("loading", "Starting local Python sandbox");
    pyPromise = (async () => {
      await loadScript("/pyodide/pyodide.js");
      if (!window.loadPyodide) throw new Error("Pyodide runtime unavailable");
      const py = await window.loadPyodide({ indexURL: "/pyodide/" });
      statusListener?.("loading", "Loading pandas into the sandbox");
      await py.loadPackage("pandas");
      statusListener?.("ready");
      return py;
    })().catch((e) => {
      pyPromise = null;
      statusListener?.("error", (e as Error).message);
      throw e;
    });
  }
  return pyPromise;
}

function extractPythonError(e: unknown): string {
  const err = e as { message?: string };
  const msg = err?.message ?? String(e);
  return msg.length > 1800 ? msg.slice(msg.length - 1800) : msg;
}

export function createBrowserRunner(): PythonRunner {
  return runInBrowser("analyze");
}

/** Runner for Audit mode: executes generated code that defines check_claims(df). */
export function createBrowserCheckRunner(): PythonRunner {
  return runInBrowser("check_claims");
}

function runInBrowser(entry: "analyze" | "check_claims"): PythonRunner {
  return async (code: string, rows: Row[]): Promise<ExecResult> => {
    const py = await getBrowserEngine();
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
