"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowRight, ArrowUpRight, Database, FileSpreadsheet, Github, Loader2, Lock, Plus, RotateCcw, Send, ShieldAlert, Sparkles } from "lucide-react";
import AuditCard, { claimToReceipt } from "./AuditCard";
import AuditTrail, { AuditRunTrail } from "@/components/AuditTrail";
import AnswerCard from "@/components/AnswerCard";
import DataTable from "@/components/DataTable";
import FlagsPanel from "@/components/FlagsPanel";
import Landing from "@/components/Landing";
import Logo from "@/components/Logo";
import PipelineStepper from "@/components/PipelineStepper";
import ReceiptsDrawer from "@/components/ReceiptsDrawer";
import RouteBar from "@/components/RouteBar";
import { auditAnswer } from "@/lib/claims";
import { callNexusViaProxy } from "@/lib/nexusClient";
import { decodeTextBuffer, parseCsvText, parseFile } from "@/lib/parse";
import { profileDataset } from "@/lib/profiler";
import { PipelineError, runPipeline } from "@/lib/pipeline";
import { createBrowserCheckRunner, createBrowserRunner, getBrowserEngine, onEngineStatus } from "@/lib/pyodideRunner";
import { SAMPLE_AI_ANSWERS, SAMPLES, csvSampleRows, suggestQuestions } from "@/lib/samples";
import type { Answer, AuditedClaim, AuditResult, Currency, Dataset, PipelineProgress } from "@/lib/types";

type Tab = "answer" | "audit" | "data";
type Scenario = "recorded" | "deduped";
type Mode = "ask" | "audit";

const GITHUB_URL = "https://github.com/santhosh-latentforce/proofsheet";

export default function Workspace() {
  const [engine, setEngine] = useState<{ status: "idle" | "loading" | "ready" | "error"; detail?: string }>({ status: "idle" });
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [sampleId, setSampleId] = useState<string | undefined>(undefined);
  const [loadingSample, setLoadingSample] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [mode, setMode] = useState<Mode>("ask");
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [events, setEvents] = useState<PipelineProgress[]>([]);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [scenario, setScenario] = useState<Scenario>("recorded");
  const [tab, setTab] = useState<Tab>("answer");
  const [runError, setRunError] = useState<string | null>(null);
  const [drawerFactId, setDrawerFactId] = useState<number | null>(null);

  const [auditText, setAuditText] = useState("");
  const [auditing, setAuditing] = useState(false);
  const [auditEvents, setAuditEvents] = useState<{ step: string; status: string; detail?: string }[]>([]);
  const [audit, setAudit] = useState<AuditResult | null>(null);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [gettingAnswer, setGettingAnswer] = useState(false);
  const [auditDrawerClaim, setAuditDrawerClaim] = useState<AuditedClaim | null>(null);

  const [highlightRows, setHighlightRows] = useState<number[]>([]);
  const [activeFlagId, setActiveFlagId] = useState<string | null>(null);

  const askingRef = useRef(false);
  const auditingRef = useRef(false);

  useEffect(() => {
    onEngineStatus((status, detail) => setEngine({ status, detail }));
    setEngine({ status: "loading", detail: "Starting local Python sandbox" });
    getBrowserEngine()
      .then(() => setEngine({ status: "ready" }))
      .catch((e: Error) => setEngine({ status: "error", detail: e.message }));
  }, []);

  const resetAnswerState = () => {
    setAnswer(null);
    setQuestion("");
    setEvents([]);
    setRunError(null);
    setScenario("recorded");
    setTab("answer");
    setDrawerFactId(null);
    setHighlightRows([]);
    setActiveFlagId(null);
    setAuditText("");
    setAudit(null);
    setAuditEvents([]);
    setAuditError(null);
    setAuditDrawerClaim(null);
  };

  const loadSample = useCallback(async (id: string) => {
    const meta = SAMPLES.find((s) => s.id === id);
    if (!meta) return;
    setLoadingSample(id);
    setLoadError(null);
    try {
      const res = await fetch(`/datasets/${meta.file}`);
      if (!res.ok) throw new Error(`Could not load ${meta.file} (${res.status})`);
      const table = parseCsvText(decodeTextBuffer(await res.arrayBuffer()));
      const profiled = profileDataset(table.rows, table.columns, { name: meta.name, currency: meta.currency });
      setDataset({ ...profiled, id: meta.id, name: meta.name, sourceUrl: meta.sourceUrl, license: meta.license });
      setSampleId(meta.id);
      setMode("ask");
      resetAnswerState();
    } catch (e) {
      setLoadError((e as Error).message);
    } finally {
      setLoadingSample(null);
    }
  }, []);

  const loadFile = useCallback(async (file: File) => {
    setLoadError(null);
    try {
      const table = await parseFile(file);
      if (table.columns.length === 0 || table.rows.length === 0) throw new Error("That file looks empty — no header row or data rows found.");
      const profiled = profileDataset(table.rows, table.columns, { name: file.name });
      setDataset({ ...profiled, id: "upload", name: file.name });
      setSampleId(undefined);
      setMode("ask");
      resetAnswerState();
    } catch (e) {
      setLoadError(`Could not read ${file.name}: ${(e as Error).message}`);
    }
  }, []);

  const changeCurrency = (currency: Currency) => {
    if (!dataset || dataset.currency === currency) return;
    const profiled = profileDataset(dataset.rows, dataset.columns, { name: dataset.name, currency });
    setDataset({ ...profiled, id: dataset.id, name: dataset.name, sourceUrl: dataset.sourceUrl, license: dataset.license });
  };

  const ask = useCallback(
    async (override?: string) => {
      const text = (override ?? question).trim();
      if (!text || !dataset || askingRef.current) return;
      askingRef.current = true;
      setAsking(true);
      setQuestion(text);
      setRunError(null);
      setEvents([]);
      setAnswer(null);
      setDrawerFactId(null);
      setScenario("recorded");
      setTab("answer");
      setHighlightRows([]);
      setActiveFlagId(null);
      try {
        const result = await runPipeline(dataset, text, {
          callModel: callNexusViaProxy,
          runPython: createBrowserRunner(),
          onProgress: (p) => setEvents((prev) => [...prev, p]),
        });
        setAnswer(result);
      } catch (e) {
        const err = e as PipelineError;
        setRunError(err.message || "Something went wrong while answering.");
      } finally {
        askingRef.current = false;
        setAsking(false);
      }
    },
    [dataset, question],
  );

  const runAudit = useCallback(
    async (override?: string) => {
      const text = (override ?? auditText).trim();
      if (!text || !dataset || auditingRef.current) return;
      auditingRef.current = true;
      setAuditing(true);
      setAuditError(null);
      setAudit(null);
      setAuditEvents([]);
      setAuditDrawerClaim(null);
      setTab("answer");
      setAuditText(text);
      try {
        const result = await auditAnswer(dataset, text, {
          callModel: callNexusViaProxy,
          runPython: createBrowserCheckRunner(),
          runCheckPython: createBrowserCheckRunner(),
          onProgress: (p) => setAuditEvents((prev) => [...prev, { step: p.step, status: p.status, detail: p.detail }]),
        });
        setAudit(result);
      } catch (e) {
        setAuditError((e as Error).message || "Could not audit that answer.");
      } finally {
        auditingRef.current = false;
        setAuditing(false);
      }
    },
    [auditText, dataset],
  );

  const getLiveAnswer = useCallback(async () => {
    if (!dataset || gettingAnswer || auditingRef.current) return;
    setGettingAnswer(true);
    setAuditError(null);
    setAudit(null);
    setMode("audit");
    try {
      const q = suggestQuestions(sampleId, dataset.columns)[0] ?? "Summarise the key numbers in this dataset.";
      const msgs = [
        {
          role: "system" as const,
          content:
            "You are a data analyst answering a question about a dataset from its profile and first rows. You cannot run code. Answer directly in 2-4 sentences and state specific numbers (totals, averages, counts) confidently. Plain text only, no markdown.",
        },
        {
          role: "user" as const,
          content: `DATASET PROFILE\n${dataset.promptProfile}\n\nSAMPLE ROWS (first 20 of ${dataset.rows.length})\n${csvSampleRows(dataset.rows, dataset.columns, 20)}\n\nQUESTION\n${q}`,
        },
      ];
      // Reasoning models can spend tokens thinking; allow a generous cap and retry once on an empty response.
      let text = "";
      for (let attempt = 0; attempt < 2 && !text; attempt++) {
        const resp = await callNexusViaProxy(msgs, { temperature: 0.2, maxTokens: 4000 });
        text = resp.content.trim();
      }
      if (!text) throw new Error("The one-shot model returned an empty answer. Try again.");
      setAuditText(text);
      setGettingAnswer(false);
      await runAudit(text);
    } catch (e) {
      setAuditError(`Could not get a live AI answer: ${(e as Error).message}`);
      setGettingAnswer(false);
    }
  }, [dataset, gettingAnswer, runAudit, sampleId]);

  const newFile = () => {
    setDataset(null);
    setSampleId(undefined);
    setLoadError(null);
    setMode("ask");
    resetAnswerState();
  };

  const activeScenarioData = answer ? (scenario === "deduped" && answer.scenarios.deduped ? answer.scenarios.deduped : answer.scenarios.recorded) : null;
  const drawerFact = drawerFactId !== null && activeScenarioData ? activeScenarioData.facts.find((f) => f.id === drawerFactId) ?? null : null;
  const sampleAiAnswer = sampleId ? SAMPLE_AI_ANSWERS[sampleId] : undefined;

  const tabs: { key: Tab; label: string; disabled?: boolean }[] = [
    { key: "answer", label: mode === "audit" ? "Audit" : "Answer" },
    { key: "audit", label: "Audit trail", disabled: !answer && !audit },
    { key: "data", label: "Data" },
  ];

  return (
    <div className="hero-glow flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-paper/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[58px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={newFile} className="focus-ring shrink-0 rounded-lg" aria-label="ProofSheet home">
              <Logo compactOnMobile />
            </button>
            <span className="mono hidden items-center gap-2 rounded-full border border-line bg-card px-2.5 py-1 text-[9.5px] font-medium uppercase tracking-[0.14em] text-muted lg:inline-flex">
              <Lock className="h-3 w-3 text-mint" /> Local compute
              <span className="text-line-2">·</span>
              <Sparkles className="h-3 w-3 text-green" /> Nexus Auto
            </span>
          </div>

          <div className="flex items-center gap-2">
            {dataset && (
              <>
                <div className="mono hidden max-w-[250px] items-center gap-2 rounded-lg border border-line bg-card px-2.5 py-1.5 text-[11px] text-ink-2 md:flex">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-[2px] bg-mint" />
                  <span className="truncate">{dataset.name}</span>
                  <span className="shrink-0 text-faint">
                    {dataset.rows.length.toLocaleString()} × {dataset.columns.length}
                  </span>
                </div>
                <div className="flex items-center rounded-xl border border-line bg-card p-1">
                  {tabs.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      disabled={t.disabled}
                      onClick={() => setTab(t.key)}
                      className={`focus-ring whitespace-nowrap rounded-lg px-2 py-1.5 text-[12px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-35 sm:px-2.5 ${
                        tab === t.key ? "bg-green font-semibold text-[#0b0e06]" : "text-muted hover:text-ink"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={newFile}
                  className="focus-ring inline-flex items-center gap-1 rounded-lg border border-line bg-card px-2.5 py-1.5 text-[12px] font-medium text-ink-2 transition-colors hover:border-green/50 hover:text-green"
                >
                  <Plus className="h-3.5 w-3.5" /> <span className="hidden sm:inline">New file</span>
                </button>
              </>
            )}
            <a href="/eval" className="mono hidden items-center rounded-lg border border-line bg-card px-2.5 py-1.5 text-[11px] font-medium text-ink-2 transition-colors hover:border-green/50 hover:text-green sm:inline-flex">
              /eval
            </a>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-card text-muted transition-colors hover:text-ink"
              aria-label="Source on GitHub"
            >
              <Github className="h-4 w-4" />
            </a>
          </div>
        </div>
      </header>

      {!dataset ? (
        <Landing onSample={loadSample} onFile={loadFile} loadingSample={loadingSample} engine={engine} error={loadError} />
      ) : (
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-7">
          <div className="grid gap-5 lg:grid-cols-[292px_minmax(0,1fr)] lg:gap-0">
            <aside className="order-2 space-y-5 lg:order-1 lg:sticky lg:top-[74px] lg:self-start lg:border-r lg:border-line lg:pr-6">
              <div className="rounded-2xl border border-line bg-gradient-to-b from-raised to-card p-4">
                <div className="mono text-[9.5px] uppercase tracking-[0.18em] text-green">Case file · 01</div>
                <div className="mt-2 flex items-start gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-paper text-mint">
                    <FileSpreadsheet className="h-5 w-5" strokeWidth={1.8} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14.5px] font-semibold tracking-[-0.015em]" title={dataset.name}>
                      {dataset.name}
                    </div>
                    <div className="mono mt-1 text-[10.5px] uppercase tracking-[0.05em] text-muted">
                      {dataset.rows.length.toLocaleString()} rows · {dataset.columns.length} cols
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                  <label className="mono text-[10px] uppercase tracking-[0.1em] text-muted" htmlFor="currency">
                    Report currency
                  </label>
                  <select
                    id="currency"
                    value={dataset.currency}
                    onChange={(e) => changeCurrency(e.target.value as Currency)}
                    className="mono focus-ring rounded-lg border border-line bg-paper px-2 py-1 text-[11px] text-ink outline-none"
                  >
                    <option value="GBP">GBP £</option>
                    <option value="USD">USD $</option>
                    <option value="EUR">EUR €</option>
                  </select>
                </div>
                {dataset.amountColumn && (
                  <div className="mono mt-3 flex items-center justify-between text-[10px] uppercase tracking-[0.08em] text-faint">
                    <span>Amount column</span>
                    <span className="rounded-md border border-line bg-paper px-2 py-0.5 text-[10px] text-ink-2">{dataset.amountColumn}</span>
                  </div>
                )}
                {dataset.sourceUrl && (
                  <a
                    href={dataset.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mono mt-2 inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.08em] text-muted underline decoration-line-2 underline-offset-4 hover:text-green"
                  >
                    {dataset.license ?? "Source"} <ArrowUpRight className="h-3 w-3" />
                  </a>
                )}
              </div>

              <FlagsPanel
                dataset={dataset}
                activeFlagId={activeFlagId}
                onShowRows={(rows, flagId) => {
                  setHighlightRows(rows);
                  setActiveFlagId(flagId);
                  setTab("data");
                }}
              />

              <div className="hidden lg:block">
                <div className="mono mb-2.5 flex items-center justify-between px-0.5 text-[9.5px] uppercase tracking-[0.18em] text-faint">
                  <span>Ask next</span>
                </div>
                <div className="space-y-1.5">
                  {suggestQuestions(sampleId, dataset.columns).map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={asking || auditing}
                      onClick={() => {
                        setMode("ask");
                        void ask(q);
                      }}
                      className="group focus-ring flex w-full items-start justify-between gap-2 rounded-xl border border-line bg-card/60 px-3 py-2.5 text-left text-[12px] leading-snug text-ink-2 transition-all hover:border-green/45 hover:bg-green/5 hover:text-ink disabled:opacity-50"
                    >
                      <span>{q}</span>
                      <ArrowRight className="mt-0.5 h-3 w-3 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-green" />
                    </button>
                  ))}
                </div>
              </div>
            </aside>

            <section className="order-1 min-w-0 space-y-4 lg:order-2 lg:pl-7">
              <div className="rounded-2xl border border-line-2 bg-gradient-to-b from-raised to-card p-2 shadow-[0_0_0_4px_rgba(200,245,96,0.04)] sm:p-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1.5 pb-1 pt-1">
                  <div className="flex items-center rounded-lg border border-line bg-paper/60 p-0.5">
                    <button
                      type="button"
                      onClick={() => setMode("ask")}
                      className={`focus-ring rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${mode === "ask" ? "bg-green font-semibold text-[#0b0e06]" : "text-muted hover:text-ink"}`}
                    >
                      Ask the file
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode("audit")}
                      className={`focus-ring inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${mode === "audit" ? "bg-green font-semibold text-[#0b0e06]" : "text-muted hover:text-ink"}`}
                    >
                      <ShieldAlert className="h-3 w-3" /> Audit an AI answer
                    </button>
                  </div>
                  {mode === "audit" && (
                    <span className="mono hidden text-[9.5px] uppercase tracking-[0.08em] text-faint sm:inline">Extract claims → recompute locally → stamp verdict</span>
                  )}
                </div>

                {mode === "ask" ? (
                  <div className="flex items-end gap-2">
                    <span className="mono hidden select-none pb-3 pl-2.5 text-[18px] text-green sm:inline">›</span>
                    <textarea
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                          e.preventDefault();
                          void ask();
                        }
                      }}
                      rows={1}
                      placeholder="Ask a question about this file…"
                      disabled={asking}
                      className="max-h-36 min-h-[44px] flex-1 resize-none bg-transparent px-2 py-2.5 text-[15px] leading-relaxed text-ink outline-none placeholder:text-faint disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => void ask()}
                      disabled={asking || !question.trim()}
                      className="focus-ring inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-green px-4 text-[13px] font-semibold text-[#0b0e06] transition-all hover:bg-green-2 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      {asking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      {asking ? "Working…" : "Ask"}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <textarea
                      value={auditText}
                      onChange={(e) => setAuditText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                          e.preventDefault();
                          void runAudit();
                        }
                      }}
                      rows={3}
                      placeholder="Paste an AI answer about this file… e.g. “Defra spent £410.8M across 2,249 rows…”"
                      disabled={auditing || gettingAnswer}
                      className="max-h-44 min-h-[76px] w-full resize-y rounded-xl bg-paper/40 px-3.5 py-3 text-[14px] leading-relaxed text-ink outline-none placeholder:text-faint disabled:opacity-60"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void runAudit()}
                        disabled={auditing || gettingAnswer || !auditText.trim()}
                        className="focus-ring inline-flex h-10 items-center gap-2 rounded-xl bg-green px-4 text-[13px] font-semibold text-[#0b0e06] transition-all hover:bg-green-2 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        {auditing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldAlert className="h-4 w-4" />}
                        {auditing ? "Auditing…" : "Audit answer"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void getLiveAnswer()}
                        disabled={auditing || gettingAnswer}
                        className="focus-ring inline-flex h-10 items-center gap-1.5 rounded-xl border border-line-2 bg-card px-3 text-[12px] font-medium text-ink-2 transition-colors hover:border-green/55 hover:text-green disabled:opacity-40"
                      >
                        {gettingAnswer ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-green" />}
                        {gettingAnswer ? "Asking a one-shot model…" : "Get a live AI answer to audit"}
                      </button>
                      {sampleAiAnswer && (
                        <button
                          type="button"
                          onClick={() => {
                            setAuditText(sampleAiAnswer);
                            void runAudit(sampleAiAnswer);
                          }}
                          disabled={auditing || gettingAnswer}
                          className="focus-ring inline-flex h-10 items-center gap-1.5 rounded-xl border border-line px-3 text-[12px] font-medium text-muted transition-colors hover:border-green/45 hover:text-ink disabled:opacity-40"
                        >
                          Try a sample AI answer
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2 px-2.5 pb-1 font-mono text-[10px] uppercase tracking-[0.08em] text-faint">
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`h-1.5 w-1.5 rounded-full ${engine.status === "ready" ? "bg-mint shadow-[0_0_8px_#3ef0a8]" : engine.status === "error" ? "bg-red" : "bg-amber dot-pulse"}`} />
                    {engine.status === "ready" ? "Local sandbox ready" : engine.status === "error" ? "Sandbox error" : engine.detail ?? "Warming local sandbox…"}
                  </span>
                  <span className="hidden sm:inline">⌘↵ to run · file stays on this device</span>
                </div>
              </div>

              {mode === "ask" && (asking || answer) && tab === "answer" && <PipelineStepper asking={asking} events={events} answer={answer} />}

              {mode === "ask" && runError && !asking && (
                <div className="animate-fade-up rounded-2xl border border-red-line bg-red-tint p-4">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-semibold text-red">Could not complete this analysis</div>
                      <div className="mt-1 break-words text-[12.5px] leading-relaxed text-ink-2">{runError}</div>
                      <button
                        type="button"
                        onClick={() => void ask(question)}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-red-line bg-card px-3 py-1.5 text-[12px] font-medium text-red transition-colors hover:bg-red-tint"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Try again
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {mode === "audit" && auditError && !auditing && (
                <div className="animate-fade-up rounded-2xl border border-red-line bg-red-tint p-4">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-semibold text-red">Could not audit this answer</div>
                      <div className="mt-1 break-words text-[12.5px] leading-relaxed text-ink-2">{auditError}</div>
                      <button
                        type="button"
                        onClick={() => void runAudit(auditText)}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-red-line bg-card px-3 py-1.5 text-[12px] font-medium text-red transition-colors hover:bg-red-tint"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Try again
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {tab === "answer" && mode === "ask" && (
                <>
                  {answer ? (
                    <>
                      <AnswerCard
                        answer={answer}
                        dataset={dataset}
                        scenario={scenario}
                        onScenarioChange={setScenario}
                        currency={dataset.currency}
                        onFactClick={(id) => setDrawerFactId(id)}
                        onOpenAudit={() => setTab("audit")}
                      />
                      <RouteBar steps={answer.steps} totalMs={answer.totalMs} onOpenAudit={() => setTab("audit")} />
                    </>
                  ) : asking ? (
                    <AskingPlaceholder dataset={dataset} events={events} />
                  ) : (
                    <EmptyAnswerState onPick={(q) => ask(q)} questions={suggestQuestions(sampleId, dataset.columns)} />
                  )}
                </>
              )}

              {tab === "answer" && mode === "audit" && (
                <>
                  {audit ? (
                    <>
                      <AuditCard audit={audit} currency={dataset.currency} onReceiptClick={(c) => setAuditDrawerClaim(c)} />
                      <RouteBar steps={audit.steps} totalMs={audit.totalMs} onOpenAudit={() => setTab("audit")} />
                    </>
                  ) : auditing || gettingAnswer ? (
                    <AuditProgress events={auditEvents} gettingAnswer={gettingAnswer} />
                  ) : (
                    <EmptyAuditState hasSample={Boolean(sampleAiAnswer)} onSample={() => sampleAiAnswer && (setAuditText(sampleAiAnswer), void runAudit(sampleAiAnswer))} onLive={() => void getLiveAnswer()} />
                  )}
                </>
              )}

              {tab === "audit" &&
                (answer ? (
                  <AuditTrail dataset={dataset} answer={answer} currency={dataset.currency} scenario={scenario} />
                ) : audit ? (
                  <AuditRunTrail audit={audit} />
                ) : (
                  <EmptyTabState icon={<Database className="h-5 w-5" />} title="No audit trail yet" body="Ask a question or audit an AI answer first — every run records its route, code and data flags here." />
                ))}

              {tab === "data" && (
                <DataTable
                  dataset={dataset}
                  highlightRows={highlightRows}
                  activeFlagId={activeFlagId}
                  onClearHighlight={() => {
                    setHighlightRows([]);
                    setActiveFlagId(null);
                  }}
                />
              )}
            </section>
          </div>
        </main>
      )}

      <footer className="mt-auto border-t border-line">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-2 px-4 py-4 text-[11.5px] text-muted sm:flex-row sm:items-center sm:px-7">
          <div className="max-w-2xl">ProofSheet — built for the Fireworks Ultra-fast Buildathon. Numbers are computed in your browser; the model plans, writes code, and never types a figure.</div>
          <div className="mono flex items-center gap-4 text-[10px] uppercase tracking-[0.1em]">
            <a href="/eval" className="hover:text-green">
              Eval
            </a>
            <span className="text-faint">Nexus Auto · open-weight models</span>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="underline decoration-line-2 underline-offset-4 hover:text-green">
              GitHub
            </a>
          </div>
        </div>
      </footer>

      {drawerFact && answer && (
        <ReceiptsDrawer
          fact={drawerFact}
          result={activeScenarioData?.result ?? null}
          dataset={dataset!}
          code={answer.code}
          currency={dataset!.currency}
          scenario={scenario}
          onClose={() => setDrawerFactId(null)}
        />
      )}

      {auditDrawerClaim && audit && (
        <ReceiptsDrawer
          fact={claimToReceipt(auditDrawerClaim).fact}
          result={claimToReceipt(auditDrawerClaim).result}
          dataset={dataset!}
          code={audit.code}
          currency={dataset!.currency}
          scenario="recorded"
          onClose={() => setAuditDrawerClaim(null)}
        />
      )}
    </div>
  );
}

function AuditProgress({ events, gettingAnswer }: { events: { step: string; status: string; detail?: string }[]; gettingAnswer: boolean }) {
  const active = [...events].reverse().find((e) => e.status === "start")?.step;
  const stages = [
    { key: "claims", label: "Extract numeric claims" },
    { key: "check", label: "Write verification code" },
    { key: "execute", label: "Recompute every claim in the browser" },
    { key: "verdict", label: "Stamp verdict" },
  ];
  const current = gettingAnswer ? "live" : active ?? (events.some((e) => e.step === "verdict") ? "verdict" : "claims");
  return (
    <div className="animate-fade-up rounded-2xl border border-line bg-card p-6">
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-green/15 text-green">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
        <div>
          <div className="text-[14px] font-semibold tracking-[-0.01em]">{gettingAnswer ? "Asking a one-shot open model for an answer to audit…" : "Auditing the AI answer — every number is being recomputed locally"}</div>
          <div className="mono mt-1 text-[10.5px] uppercase tracking-[0.06em] text-muted">Nexus Auto → local pandas sandbox → verdict</div>
        </div>
      </div>
      <div className="mt-5 grid gap-2 sm:grid-cols-4">
        {stages.map((s) => {
          const done = events.some((e) => e.step === s.key && e.status === "ok") || events.some((e) => e.step === "done");
          const running = current === s.key;
          return (
            <div key={s.key} className={`mono rounded-xl border px-3 py-2.5 text-[10px] uppercase tracking-[0.06em] ${done ? "border-mint-line bg-mint/5 text-mint" : running ? "border-amber-line bg-amber-tint text-amber" : "border-line text-faint"}`}>
              {done ? "✓ " : running ? "… " : ""}
              {s.label}
            </div>
          );
        })}
      </div>
      <div className="mt-5 space-y-2.5">
        <div className="shimmer h-4 w-11/12 rounded-md" />
        <div className="shimmer h-4 w-4/5 rounded-md" />
        <div className="shimmer h-16 w-full rounded-xl" />
      </div>
    </div>
  );
}

function EmptyAuditState({ hasSample, onSample, onLive }: { hasSample: boolean; onSample: () => void; onLive: () => void }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-6 sm:p-8">
      <div className="mono text-[9.5px] font-medium uppercase tracking-[0.18em] text-green">Audit mode</div>
      <h2 className="mt-2.5 text-[26px] font-semibold tracking-[-0.03em] text-ink">
        Your AI said this about your data. <span className="serif-accent text-green">Let&apos;s check.</span>
      </h2>
      <p className="mt-2.5 max-w-2xl text-[14px] leading-relaxed text-muted">
        Paste any AI answer about this file — or ask a one-shot model live. ProofSheet extracts every numeric claim, recomputes it in your browser with pandas, and stamps it{" "}
        <span className="text-mint">verified</span>, <span className="text-red">wrong</span> or <span className="text-amber">unsupported</span> with a receipt.
      </p>
      <div className="mt-6 flex flex-wrap gap-2.5">
        {hasSample && (
          <button type="button" onClick={onSample} className="focus-ring inline-flex h-11 items-center gap-2 rounded-xl bg-green px-4 text-[13px] font-semibold text-[#0b0e06] transition-colors hover:bg-green-2">
            <ShieldAlert className="h-4 w-4" /> Audit a sample AI answer
          </button>
        )}
        <button type="button" onClick={onLive} className="focus-ring inline-flex h-11 items-center gap-2 rounded-xl border border-line-2 bg-card px-4 text-[13px] font-medium text-ink-2 transition-colors hover:border-green/55 hover:text-green">
          <Sparkles className="h-4 w-4 text-green" /> Get a live AI answer to audit
        </button>
      </div>
      <div className="mt-7 grid gap-4 border-t border-line pt-5 text-[12px] text-muted sm:grid-cols-3">
        <div className="flex items-start gap-2.5">
          <span className="mono mt-0.5 text-[10px] text-green">01</span>
          <span>
            <span className="font-medium text-ink-2">Extract claims.</span> Nexus Auto reads the answer and lists every number it states — totals, averages, counts, percentages.
          </span>
        </div>
        <div className="flex items-start gap-2.5">
          <span className="mono mt-0.5 text-[10px] text-green">02</span>
          <span>
            <span className="font-medium text-ink-2">Recompute locally.</span> Generated pandas checks run in your browser — the model never decides what is right.
          </span>
        </div>
        <div className="flex items-start gap-2.5">
          <span className="mono mt-0.5 text-[10px] text-green">03</span>
          <span>
            <span className="font-medium text-ink-2">Stamp &amp; trace.</span> Each claim gets a verdict, the delta, the de-duplicated value when it matters, and a receipt.
          </span>
        </div>
      </div>
    </div>
  );
}

function AskingPlaceholder({ dataset, events }: { dataset: Dataset; events: PipelineProgress[] }) {
  const current = [...events].reverse().find((e) => e.status === "start")?.step ?? "plan";
  const messages: Record<string, string> = {
    plan: "Nexus Auto is reading the profile and planning the analysis…",
    code: "Writing Python against your exact columns…",
    execute: "Running the code in the local sandbox…",
    verify: "Tracing figures back to source rows…",
    scenario: "Re-running on the de-duplicated file to compare…",
    narrate: "Writing an answer with placeholder-only figures…",
    repair: "Fixing a code error and re-running…",
    profile: "Profiling…",
    done: "Done",
  };
  return (
    <div className="animate-fade-up rounded-2xl border border-line bg-card p-6">
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-green/15 text-green">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
        <div>
          <div className="text-[14px] font-semibold tracking-[-0.01em]">{messages[current] ?? "Working…"}</div>
          <div className="mono mt-1 text-[10.5px] uppercase tracking-[0.06em] text-muted">
            {dataset.name} · {dataset.rows.length.toLocaleString()} rows · computed locally
          </div>
        </div>
      </div>
      <div className="mt-5 space-y-2.5">
        <div className="shimmer h-4 w-11/12 rounded-md" />
        <div className="shimmer h-4 w-4/5 rounded-md" />
        <div className="shimmer h-20 w-full rounded-xl" />
      </div>
    </div>
  );
}

function EmptyAnswerState({ questions, onPick }: { questions: string[]; onPick: (q: string) => void }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-6 sm:p-8">
      <div className="mono text-[9.5px] font-medium uppercase tracking-[0.18em] text-green">Ready when you are</div>
      <h2 className="mt-2.5 text-[26px] font-semibold tracking-[-0.03em] text-ink">
        Ask a question. <span className="serif-accent text-green">Check every number.</span>
      </h2>
      <p className="mt-2.5 max-w-xl text-[14px] leading-relaxed text-muted">
        ProofSheet plans the analysis with Nexus Auto, writes Python, runs it in your browser, traces the figures to source rows, and flags any dirty
        data that changes the answer.
      </p>
      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        {questions.slice(0, 4).map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => onPick(q)}
            className="group focus-ring flex items-center justify-between gap-3 rounded-xl border border-line bg-paper/40 px-4 py-3 text-left text-[13px] font-medium text-ink-2 transition-all hover:border-green/45 hover:bg-green/5 hover:text-ink"
          >
            <span>{q}</span>
            <ArrowRight className="h-4 w-4 shrink-0 text-faint transition-all group-hover:translate-x-0.5 group-hover:text-green" />
          </button>
        ))}
      </div>
      <div className="mt-7 grid gap-4 border-t border-line pt-5 text-[12px] text-muted sm:grid-cols-3">
        <div className="flex items-start gap-2.5">
          <span className="mono mt-0.5 text-[10px] text-green">01</span>
          <span>
            <span className="font-medium text-ink-2">Nexus Auto plans &amp; codes.</span> Each step is a separate <span className="mono">auto</span> call, routed to the best open model for the turn.
          </span>
        </div>
        <div className="flex items-start gap-2.5">
          <span className="mono mt-0.5 text-[10px] text-green">02</span>
          <span>
            <span className="font-medium text-ink-2">Your browser computes.</span> Python + pandas run in a local WebAssembly sandbox. Your file never leaves the device.
          </span>
        </div>
        <div className="flex items-start gap-2.5">
          <span className="mono mt-0.5 text-[10px] text-green">03</span>
          <span>
            <span className="font-medium text-ink-2">Every figure has a receipt.</span> Click a number to see its source rows and the exact code behind it.
          </span>
        </div>
      </div>
    </div>
  );
}

function EmptyTabState({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-10 text-center">
      <div className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-paper-2 text-muted">{icon}</div>
      <h3 className="mt-3 text-[15px] font-semibold">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-[12.5px] text-muted">{body}</p>
    </div>
  );
}
