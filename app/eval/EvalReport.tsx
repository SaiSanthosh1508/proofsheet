"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronDown,
  FlaskConical,
  Github,
  Loader2,
  Route,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import Logo from "@/components/Logo";
import { formatCost, formatModelName, formatMs, formatValue } from "@/lib/format";

const GITHUB_URL = "https://github.com/santhosh-latentforce/proofsheet";
const TOLERANCE_LABEL = "within 0.05% of a deterministic pandas reference";

interface ProofsheetResult {
  ok: boolean;
  value?: number;
  dedupedValue?: number;
  correct: boolean;
  latencyMs: number;
  calls: number;
  costUsd: number;
  flaggedDuplicates: boolean;
  grounded: boolean;
  models?: string[];
  error?: string;
}

interface BaselineResult {
  ok: boolean;
  failed?: boolean;
  value?: number;
  correct: boolean;
  latencyMs: number;
  mentionsTrap: boolean;
  explanation: string;
  model?: string;
}

interface EvalRow {
  id: string;
  dataset: string;
  question: string;
  trap?: string;
  expected: number;
  proofsheet: ProofsheetResult;
  baseline: BaselineResult;
}

interface EvalTotals {
  n: number;
  psCorrect: number;
  baseCorrect: number;
  baseAnswered?: number;
  baseFailed?: number;
  trapTotal: number;
  psFlagged: number;
  baseMentioned: number;
  grounded: number;
  psAvgMs: number;
  baseAvgMs: number;
  psCost: number;
  modelCounts?: Record<string, number>;
  baselineModelCounts?: Record<string, number>;
}

interface EvalPayload {
  generatedAt?: string;
  totals: EvalTotals;
  results: EvalRow[];
}

type LoadState =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "error" }
  | { status: "ready"; data: EvalPayload };

type Filter = "all" | "ps-miss" | "base-wrong" | "base-excluded" | "traps";

const DATASET_LABEL: Record<string, string> = {
  defra: "Defra",
  hmt: "HMT",
  nyc311: "NYC 311",
};

const DATASET_TITLE: Record<string, string> = {
  defra: "Defra spend · Mar 2024",
  hmt: "HM Treasury spend · Jan 2019",
  nyc311: "NYC 311 requests · sample",
};

function datasetLabel(id: string): string {
  return DATASET_LABEL[id] ?? id;
}

function deriveTotals(rows: EvalRow[]): EvalTotals {
  const trapRows = rows.filter((r) => r.trap);
  const answered = rows.filter((r) => !isBaselineExcluded(r));
  const modelCounts: Record<string, number> = {};
  const baselineModelCounts: Record<string, number> = {};
  for (const r of rows) {
    for (const m of r.proofsheet.models ?? []) modelCounts[m] = (modelCounts[m] ?? 0) + 1;
    if (!isBaselineExcluded(r) && r.baseline.model && r.baseline.model !== "—") {
      baselineModelCounts[r.baseline.model] = (baselineModelCounts[r.baseline.model] ?? 0) + 1;
    }
  }
  const n = rows.length;
  return {
    n,
    psCorrect: rows.filter((r) => r.proofsheet.correct).length,
    baseCorrect: answered.filter((r) => r.baseline.correct).length,
    baseAnswered: answered.length,
    baseFailed: n - answered.length,
    trapTotal: trapRows.length,
    psFlagged: trapRows.filter((r) => r.proofsheet.flaggedDuplicates).length,
    baseMentioned: trapRows.filter((r) => r.baseline.mentionsTrap).length,
    grounded: rows.filter((r) => r.proofsheet.grounded).length,
    psAvgMs: Math.round(rows.reduce((a, r) => a + r.proofsheet.latencyMs, 0) / Math.max(1, n)),
    baseAvgMs: Math.round(answered.reduce((a, r) => a + r.baseline.latencyMs, 0) / Math.max(1, answered.length)),
    psCost: rows.reduce((a, r) => a + r.proofsheet.costUsd, 0),
    modelCounts,
    baselineModelCounts,
  };
}

function normalizePayload(raw: unknown): EvalPayload {
  const isArray = Array.isArray(raw);
  const obj = (isArray ? {} : (raw ?? {})) as Record<string, unknown>;
  const results = (isArray ? raw : Array.isArray(obj.results) ? obj.results : []) as EvalRow[];
  const totals =
    !isArray && obj.totals && typeof obj.totals === "object"
      ? (obj.totals as EvalTotals)
      : deriveTotals(results);
  return {
    generatedAt: typeof obj.generatedAt === "string" ? obj.generatedAt : undefined,
    totals,
    results,
  };
}

function share(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.max(0, Math.min(100, (part / whole) * 100));
}

function formatStamp(iso: string | undefined): string {
  if (!iso) return "run timestamp not recorded";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

function modelEntries(counts: Record<string, number> | undefined): [string, number][] {
  return Object.entries(counts ?? {}).sort((a, b) => b[1] - a[1]);
}

export default function EvalReport() {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    fetch("/eval-results.json", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 404) {
          if (!cancelled) setState({ status: "missing" });
          return;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const raw: unknown = await res.json();
        if (!cancelled) setState({ status: "ready", data: normalizePayload(raw) });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <Link href="/" className="shrink-0" aria-label="ProofSheet home">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-line bg-card px-2.5 py-1 text-[10.5px] font-medium text-muted sm:inline-flex">
              <FlaskConical className="h-3 w-3 text-green" /> Evaluation
              <span className="text-line-2">·</span>
              <Sparkles className="h-3 w-3 text-green" /> Nexus Auto
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-3 py-1.5 text-[12px] font-medium text-ink-2 transition-colors hover:border-green/50 hover:text-green"
            >
              Open workspace <ArrowRight className="h-3.5 w-3.5" />
            </Link>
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

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 sm:py-10">
        <div className="animate-fade-up">
          <div className="mono inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-green" />
            Reproducible evaluation
          </div>
          <h1 className="mt-4 max-w-3xl text-[34px] font-semibold leading-[1.05] tracking-[-0.035em] text-ink sm:text-[44px]">
            ProofSheet vs a single-shot LLM.
            <span className="serif-accent mt-1 block text-[34px] leading-[1.1] text-green sm:text-[44px]">Same models. Same questions. Receipts.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-2">
            One workflow pastes the file into a model and asks for a number in one shot. ProofSheet plans, writes pandas, runs it locally,
            validates the result, and narrates only from computed facts. Ground truth comes from a reference pandas expression — an answer
            passes {TOLERANCE_LABEL}.
          </p>
        </div>

        {state.status === "loading" && (
          <div className="mt-10 flex items-center gap-2.5 rounded-2xl border border-line bg-card px-5 py-6 text-[13px] text-muted shadow-card">
            <Loader2 className="h-4 w-4 animate-spin text-green" /> Loading evaluation results…
          </div>
        )}

        {(state.status === "missing" || state.status === "error") && (
          <div className="mt-10 rounded-2xl border border-line bg-card p-6 shadow-card">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-tint text-amber">
                <FlaskConical className="h-5 w-5" strokeWidth={1.8} />
              </div>
              <div>
                <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
                  {state.status === "missing" ? "The evaluation run is still being generated." : "Could not load eval-results.json."}
                </h2>
                <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-muted">
                  Results are written to <span className="mono text-ink-2">public/eval-results.json</span> by{" "}
                  <span className="mono text-ink-2">npm run eval</span>. Reload once the run finishes.
                </p>
              </div>
            </div>
          </div>
        )}

        {state.status === "ready" && <EvalContent payload={state.data} />}
      </main>

      <footer className="mt-auto border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-5 py-4 text-[11.5px] text-muted sm:flex-row sm:items-center sm:px-8">
          <div>ProofSheet — built for the Fireworks Ultra-fast Buildathon. Every number computed, traced and grounded.</div>
          <div className="mono flex items-center gap-3">
            <span>Nexus Auto · open-weight models</span>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="underline decoration-line-2 underline-offset-2 hover:text-green">
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function isBaselineExcluded(row: EvalRow): boolean {
  if (typeof row.baseline.failed === "boolean") return row.baseline.failed;
  return !row.baseline.ok && typeof row.baseline.value !== "number" && /^error:/i.test(row.baseline.explanation ?? "") && row.baseline.model === "—";
}

function isDupTrap(row: EvalRow): boolean {
  return /duplicat/i.test(row.trap ?? "") || row.proofsheet.flaggedDuplicates || typeof row.proofsheet.dedupedValue === "number";
}

function dedupedDiffers(row: EvalRow): boolean {
  return (
    row.proofsheet.flaggedDuplicates &&
    typeof row.proofsheet.dedupedValue === "number" &&
    row.proofsheet.value !== undefined &&
    Math.abs(row.proofsheet.dedupedValue - row.proofsheet.value) > 1e-9
  );
}

function proofValueLabel(row: EvalRow): string {
  if (typeof row.proofsheet.value === "number") return formatValue(row.proofsheet.value, "number");
  return row.proofsheet.error ? "error" : "—";
}

function baselineValueLabel(row: EvalRow): string {
  if (typeof row.baseline.value === "number") return formatValue(row.baseline.value, "number");
  return isBaselineExcluded(row) ? "no parseable answer" : "no answer";
}

function EvalContent({ payload }: { payload: EvalPayload }) {
  const { totals, results } = payload;
  const n = totals.n || results.length;
  const psPct = share(totals.psCorrect, n);

  const answeredRows = results.filter((r) => !isBaselineExcluded(r));
  const excluded = results.length - answeredRows.length;
  const baseAnswered = answeredRows.length;
  const baseCorrect = answeredRows.filter((r) => r.baseline.correct).length;
  const basePct = share(baseCorrect, baseAnswered);
  const accuracyGap = totals.psCorrect - baseCorrect;

  const trapRows = results.filter((r) => r.trap);
  const dupTraps = trapRows.filter(isDupTrap);
  const dupAnswered = dupTraps.filter((r) => !isBaselineExcluded(r));
  const dupFlagged = dupTraps.filter((r) => r.proofsheet.flaggedDuplicates).length;
  const dupBaseMentioned = dupAnswered.filter((r) => r.baseline.mentionsTrap).length;
  const trapsHandled = trapRows.filter((r) => (isDupTrap(r) ? r.proofsheet.flaggedDuplicates : r.proofsheet.correct)).length;
  const trapAnswered = trapRows.filter((r) => !isBaselineExcluded(r));
  const baseTrapsHandled = trapAnswered.filter((r) => (isDupTrap(r) ? r.baseline.mentionsTrap : r.baseline.correct)).length;
  const trapTotal = trapRows.length || totals.trapTotal;
  const trapPct = share(trapsHandled, trapTotal);
  const baseTrapPct = share(baseTrapsHandled, trapAnswered.length || 1);

  return (
    <div className="animate-fade-up space-y-6">
      <div className="mono flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-muted">
        <span>Run: {formatStamp(payload.generatedAt)}</span>
        <span className="text-line-2">·</span>
        <span>{n} questions · 3 real public datasets</span>
        <span className="text-line-2">·</span>
        <span>model auto</span>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Headline results">
        <StatTile
          label="Numeric accuracy"
          value={`${totals.psCorrect}/${n}`}
          tone="green"
          icon={<BadgeCheck className="h-4 w-4" />}
          sub={`Single-shot baseline ${baseCorrect}/${baseAnswered} answered${excluded > 0 ? ` · ${excluded} excluded` : ""}${accuracyGap > 0 ? ` · +${accuracyGap} correct` : ""}`}
          bar={{ value: psPct, compare: basePct }}
        />
        <StatTile
          label="Trap questions handled"
          value={`${trapsHandled}/${trapTotal}`}
          tone="amber"
          icon={<AlertTriangle className="h-4 w-4" />}
          sub={`Duplicate traps surfaced ${dupFlagged}/${dupTraps.length} · baseline mentioned ${dupBaseMentioned}/${dupAnswered.length}`}
          bar={{ value: trapPct, compare: baseTrapPct }}
        />
        <StatTile
          label="Grounded narratives"
          value={`${totals.grounded}/${n}`}
          tone="green"
          icon={<ShieldCheck className="h-4 w-4" />}
          sub="No typed digits — placeholders filled from computed facts"
          bar={{ value: share(totals.grounded, n) }}
        />
        <StatTile
          label="Avg end-to-end latency"
          value={formatMs(totals.psAvgMs)}
          tone="ink"
          icon={<Route className="h-4 w-4" />}
          sub={`Baseline ${formatMs(totals.baseAvgMs)} (answered) · ProofSheet total cost ${formatCost(totals.psCost)}`}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="rounded-2xl border border-line bg-card p-5 shadow-card">
          <h2 className="text-[13px] font-semibold tracking-[-0.01em]">Head-to-head</h2>
          <p className="mt-1 text-[12px] leading-relaxed text-muted">
            Same Nexus Auto endpoint, same datasets, same questions. ProofSheet uses plan → code → local pandas → verify → narrate; the baseline
            gets the full CSV and profile in one shot, with no code execution.
          </p>
          <div className="mt-4 space-y-4">
            <CompareRow
              label="Correct numeric answers"
              detail={`${totals.psCorrect} of ${n} within tolerance${excluded > 0 ? ` · baseline ${excluded} excluded` : ""}`}
              ours={{ name: "ProofSheet", value: totals.psCorrect, total: n, pct: psPct }}
              theirs={{ name: "Baseline (answered)", value: baseCorrect, total: baseAnswered, pct: basePct }}
            />
            <CompareRow
              label="Duplicate traps surfaced"
              detail={`${dupFlagged} of ${dupTraps.length} flagged with the material difference quantified`}
              ours={{ name: "ProofSheet", value: dupFlagged, total: dupTraps.length, pct: share(dupFlagged, dupTraps.length) }}
              theirs={{
                name: "Baseline mentions duplicates",
                value: dupBaseMentioned,
                total: dupAnswered.length,
                pct: share(dupBaseMentioned, dupAnswered.length),
              }}
            />
            <CompareRow
              label="All traps handled"
              detail={`${trapsHandled} of ${trapTotal}: duplicates flagged, non-duplicate traps answered correctly`}
              ours={{ name: "ProofSheet", value: trapsHandled, total: trapTotal, pct: trapPct }}
              theirs={{ name: "Baseline (answered traps)", value: baseTrapsHandled, total: trapAnswered.length, pct: baseTrapPct }}
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-green" /> ProofSheet
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-line-2" /> Single-shot baseline
            </span>
            <span className="mono">pass = {TOLERANCE_LABEL}</span>
          </div>
        </div>

        <ModelRouting totals={totals} excluded={excluded} />
      </section>

      <ResultsTable rows={results} />

      <section className="rounded-2xl border border-line bg-card p-5 shadow-card">
        <h2 className="text-[13px] font-semibold tracking-[-0.01em]">Method &amp; limits</h2>
        <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-muted">
          <li>
            <span className="font-medium text-ink-2">Ground truth</span> is computed deterministically from the bundled CSVs by the reference
            pandas expression in <span className="mono text-ink-2">eval/questions.json</span>.
          </li>
          <li>
            <span className="font-medium text-ink-2">Baseline</span> is the same Nexus Auto model given the full profile (including the
            duplicate-impact note) and the full CSV, answering in one shot with no code execution — the usual &ldquo;paste your CSV into a
            chatbot&rdquo; workflow. It gets up to three attempts; questions with no parseable numeric answer are excluded from the baseline
            denominator, not counted as wrong.
          </li>
          <li>
            <span className="font-medium text-ink-2">ProofSheet</span> is plan → code → local Pyodide execution → validation / repair →
            grounded narrative → duplicate scenario check.
          </li>
          <li>
            <span className="font-medium text-ink-2">Honest scope:</span> {n} questions over 3 datasets is evidence that the workflow removes a
            failure mode, not a benchmark of open-weight models. ProofSheet makes 3–4 sequential calls, so it is slower and costs more per
            answer than a single call.
          </li>
        </ul>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <code className="mono rounded-lg border border-line bg-paper px-2.5 py-1.5 text-[11.5px] text-ink-2">npm run eval</code>
          <a
            href={`${GITHUB_URL}/blob/main/eval/results.md`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-card px-2.5 py-1.5 text-[11.5px] font-medium text-ink-2 transition-colors hover:border-green/50 hover:text-green"
          >
            eval/results.md <ArrowRight className="h-3 w-3" />
          </a>
          <a
            href={`${GITHUB_URL}/blob/main/eval/questions.json`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-card px-2.5 py-1.5 text-[11.5px] font-medium text-ink-2 transition-colors hover:border-green/50 hover:text-green"
          >
            eval/questions.json <ArrowRight className="h-3 w-3" />
          </a>
        </div>
      </section>
    </div>
  );
}

function StatTile({
  label,
  value,
  sub,
  tone,
  icon,
  bar,
}: {
  label: string;
  value: string;
  sub: string;
  tone: "green" | "amber" | "ink";
  icon: React.ReactNode;
  bar?: { value: number; compare?: number };
}) {
  const valueColor = tone === "green" ? "text-green" : tone === "amber" ? "text-amber" : "text-ink";
  const iconColor = tone === "green" ? "bg-green-tint text-green" : tone === "amber" ? "bg-amber-tint text-amber" : "bg-paper-2 text-ink-2";
  return (
    <div className="flex flex-col rounded-2xl border border-line bg-card p-4 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[11.5px] font-medium text-muted">{label}</div>
        <div className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${iconColor}`}>{icon}</div>
      </div>
      <div className={`mono mt-2 text-[28px] font-semibold leading-none tracking-[-0.03em] ${valueColor}`}>{value}</div>
      {bar && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper-2">
          <div className="h-full rounded-full bg-green" style={{ width: `${bar.value}%` }} />
        </div>
      )}
      <div className="mt-2 text-[11.5px] leading-snug text-muted">{sub}</div>
    </div>
  );
}

function CompareRow({
  label,
  detail,
  ours,
  theirs,
}: {
  label: string;
  detail: string;
  ours: { name: string; value: number; total: number; pct: number };
  theirs: { name: string; value: number; total: number; pct: number };
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <div className="text-[12.5px] font-medium text-ink-2">{label}</div>
        <div className="mono text-[11px] text-faint">{detail}</div>
      </div>
      <div className="mt-2 space-y-2">
        <BarLine name={ours.name} value={ours.value} total={ours.total} pct={ours.pct} strong />
        <BarLine name={theirs.name} value={theirs.value} total={theirs.total} pct={theirs.pct} />
      </div>
    </div>
  );
}

function BarLine({ name, value, total, pct, strong = false }: { name: string; value: number; total: number; pct: number; strong?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className={`w-[150px] shrink-0 truncate text-[11.5px] ${strong ? "font-medium text-ink" : "text-muted"}`} title={name}>
        {name}
      </div>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-paper-2">
        <div className={`h-full rounded-full ${strong ? "bg-green" : "bg-line-2"}`} style={{ width: `${pct}%` }} />
      </div>
      <div className={`mono w-[68px] shrink-0 text-right text-[11.5px] ${strong ? "font-semibold text-ink" : "text-muted"}`}>
        {value}/{total}
      </div>
    </div>
  );
}

function ModelRouting({ totals, excluded }: { totals: EvalTotals; excluded: number }) {
  const ours = modelEntries(totals.modelCounts);
  const allTheirs = modelEntries(totals.baselineModelCounts);
  const unserved = allTheirs.find(([m]) => m === "—")?.[1] ?? 0;
  const theirs = allTheirs.filter(([m]) => m !== "—");
  return (
    <div className="rounded-2xl border border-line bg-card p-5 shadow-card">
      <h2 className="flex items-center gap-1.5 text-[13px] font-semibold tracking-[-0.01em]">
        <Route className="h-3.5 w-3.5 text-green" /> Nexus Auto routing
      </h2>
      <p className="mt-1 text-[12px] leading-relaxed text-muted">
        Every step is a separate call with model <span className="mono text-ink-2">auto</span>. Served models come from the{" "}
        <span className="mono text-ink-2">X-Firerouter-Served-Model</span> response header.
      </p>
      <div className="mt-4 space-y-3">
        <ModelGroup title="ProofSheet — plan / code / repair / narrate" entries={ours} />
        <ModelGroup title="Baseline — one call per question (answered)" entries={theirs} />
        {excluded > 0 && (
          <p className="text-[11.5px] leading-snug text-muted">
            {excluded} baseline question{excluded === 1 ? "" : "s"} produced no parseable answer after 3 attempts and{" "}
            {excluded === 1 ? "is" : "are"} excluded from baseline accuracy — not counted as wrong.
          </p>
        )}
        {excluded === 0 && unserved > 0 && (
          <p className="text-[11.5px] leading-snug text-muted">
            {unserved} baseline call{unserved === 1 ? "" : "s"} returned no served-model header (empty or failed response).
          </p>
        )}
      </div>
      <div className="mt-4 flex items-start gap-2 rounded-xl border border-green-line/70 bg-green-tint/40 px-3 py-2.5 text-[11.5px] leading-snug text-ink-2">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green" />
        <span>Every served model in this run is open-weight. No closed-weight provider credentials are configured.</span>
      </div>
    </div>
  );
}

function ModelGroup({ title, entries }: { title: string; entries: [string, number][] }) {
  return (
    <div>
      <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-faint">{title}</div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {entries.length === 0 && <span className="text-[12px] text-muted">Not captured in this results file.</span>}
        {entries.map(([model, count]) => (
          <span
            key={model}
            className="mono inline-flex items-center gap-1.5 rounded-lg border border-line bg-paper px-2 py-1 text-[11px] text-ink-2"
            title={model}
          >
            {formatModelName(model)}
            <span className="rounded-md bg-paper-2 px-1 text-[10px] text-muted">×{count}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function ResultsTable({ rows }: { rows: EvalRow[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      all: rows.length,
      psMiss: rows.filter((r) => !r.proofsheet.correct).length,
      baseWrong: rows.filter((r) => !isBaselineExcluded(r) && !r.baseline.correct).length,
      baseExcluded: rows.filter((r) => isBaselineExcluded(r)).length,
      traps: rows.filter((r) => Boolean(r.trap)).length,
    }),
    [rows],
  );

  const visible = useMemo(() => {
    if (filter === "ps-miss") return rows.filter((r) => !r.proofsheet.correct);
    if (filter === "base-wrong") return rows.filter((r) => !isBaselineExcluded(r) && !r.baseline.correct);
    if (filter === "base-excluded") return rows.filter((r) => isBaselineExcluded(r));
    if (filter === "traps") return rows.filter((r) => Boolean(r.trap));
    return rows;
  }, [rows, filter]);

  const tabs: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "All questions", count: counts.all },
    { key: "traps", label: "Trap questions", count: counts.traps },
    { key: "base-wrong", label: "Baseline wrong", count: counts.baseWrong },
    { key: "base-excluded", label: "Baseline excluded", count: counts.baseExcluded },
    { key: "ps-miss", label: "ProofSheet missed", count: counts.psMiss },
  ];

  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div>
          <h2 className="text-[13px] font-semibold tracking-[-0.01em]">Every question, both systems</h2>
          <p className="mt-0.5 text-[12px] text-muted">Click a row for the baseline&rsquo;s reasoning and the route ProofSheet took.</p>
        </div>
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-line bg-paper p-0.5">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setFilter(t.key)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium transition-colors ${
                filter === t.key ? "bg-ink text-paper" : "text-muted hover:text-ink"
              }`}
            >
              {t.label}
              <span className={`mono text-[10px] ${filter === t.key ? "opacity-70" : "opacity-60"}`}>{t.count}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="thin-scroll hidden overflow-x-auto md:block">
        <table className="w-full min-w-[920px] border-collapse text-left text-[12.5px]">
          <thead className="bg-paper-2/70">
            <tr>
              <th scope="col" className="whitespace-nowrap border-b border-line px-4 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">
                ID
              </th>
              <th scope="col" className="border-b border-line px-3 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">
                Question
              </th>
              <th scope="col" className="whitespace-nowrap border-b border-line px-3 py-2.5 text-right text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">
                Expected
              </th>
              <th scope="col" className="whitespace-nowrap border-b border-line px-3 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">
                ProofSheet
              </th>
              <th scope="col" className="whitespace-nowrap border-b border-line px-3 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">
                Single-shot baseline
              </th>
              <th scope="col" className="whitespace-nowrap border-b border-line px-3 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted">
                Trap
              </th>
              <th scope="col" className="w-9 border-b border-line px-3 py-2.5">
                <span className="sr-only">Details</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[12.5px] text-muted">
                  Nothing in this filter —{" "}
                  {filter === "ps-miss"
                    ? "ProofSheet matched the reference on every question."
                    : filter === "base-excluded"
                      ? "the baseline produced a parseable answer on every question."
                      : "no rows match."}
                </td>
              </tr>
            )}
            {visible.map((r) => {
              const open = openId === r.id;
              return (
                <ResultRow
                  key={r.id}
                  row={r}
                  open={open}
                  onToggle={() => setOpenId(open ? null : r.id)}
                  dedupedShown={dedupedDiffers(r)}
                />
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="md:hidden">
        {visible.length === 0 && (
          <div className="px-4 py-8 text-center text-[12.5px] text-muted">
            Nothing in this filter —{" "}
            {filter === "ps-miss"
              ? "ProofSheet matched the reference on every question."
              : filter === "base-excluded"
                ? "the baseline produced a parseable answer on every question."
                : "no rows match."}
          </div>
        )}
        {visible.map((r) => (
          <MobileResultCard key={r.id} row={r} open={openId === r.id} onToggle={() => setOpenId(openId === r.id ? null : r.id)} />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-paper/40 px-4 py-3 text-[11.5px] text-muted sm:px-5">
        <span>
          Showing {visible.length} of {rows.length} questions
        </span>
        <span className="mono">accuracy tolerance 0.05% · reference = pandas expression</span>
      </div>
    </section>
  );
}

function ResultRow({
  row,
  open,
  onToggle,
  dedupedShown,
}: {
  row: EvalRow;
  open: boolean;
  onToggle: () => void;
  dedupedShown: boolean;
}) {
  const dupTrap = isDupTrap(row);
  const excluded = isBaselineExcluded(row);
  const trapHandled = dupTrap ? row.proofsheet.flaggedDuplicates : row.proofsheet.correct;
  const trapLabel = dupTrap ? (row.proofsheet.flaggedDuplicates ? "flagged" : "not flagged") : row.proofsheet.correct ? "handled" : "missed";
  const baselineTrapLabel = excluded ? "excluded" : dupTrap ? (row.baseline.mentionsTrap ? "mentions" : "silent") : row.baseline.correct ? "handled" : "silent";
  return (
    <>
      <tr
        onClick={onToggle}
        className={`cursor-pointer border-b border-line/60 align-top transition-colors ${open ? "bg-paper/70" : "hover:bg-paper/40"}`}
      >
        <td className="whitespace-nowrap px-4 py-3 align-top">
          <div className="mono text-[11.5px] font-semibold text-ink">{row.id}</div>
          <span
            className="mt-1 inline-block rounded-md border border-line bg-paper px-1.5 py-0.5 text-[10.5px] text-muted"
            title={DATASET_TITLE[row.dataset] ?? row.dataset}
          >
            {datasetLabel(row.dataset)}
          </span>
        </td>
        <td className="min-w-[260px] max-w-[380px] px-3 py-3 align-top">
          <div className="leading-snug text-ink-2">{row.question}</div>
          {row.trap && (
            <span
              className="mt-1 inline-flex items-center gap-1 rounded-md border border-amber-line bg-amber-tint px-1.5 py-0.5 text-[10px] font-medium text-amber"
              title={row.trap}
            >
              <AlertTriangle className="h-2.5 w-2.5" /> Trap
            </span>
          )}
        </td>
        <td className="mono whitespace-nowrap px-3 py-3 text-right align-top text-[11.5px] text-ink-2">{formatValue(row.expected, "number")}</td>
        <td className="whitespace-nowrap px-3 py-3 align-top">
          <Verdict ok={row.proofsheet.correct} />
          <div className="mono mt-1 text-[11.5px] text-ink">{proofValueLabel(row)}</div>
          {dedupedShown && (
            <div className="mono mt-0.5 text-[10.5px] text-muted">de-duped {formatValue(row.proofsheet.dedupedValue as number, "number")}</div>
          )}
          <div className="mono mt-0.5 text-[10px] text-faint">{formatMs(row.proofsheet.latencyMs)}</div>
        </td>
        <td className="whitespace-nowrap px-3 py-3 align-top">
          <Verdict ok={row.baseline.correct} warn={excluded} okLabel="Correct" failLabel={excluded ? "Excluded" : "Wrong"} />
          <div className="mono mt-1 text-[11.5px] text-ink">{baselineValueLabel(row)}</div>
          <div className="mono mt-0.5 text-[10px] text-faint">{formatMs(row.baseline.latencyMs)}</div>
        </td>
        <td className="whitespace-nowrap px-3 py-3 align-top">
          {row.trap ? (
            <div className="space-y-1">
              <span
                className={`mono inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium ${
                  trapHandled ? "bg-green-tint text-green" : "bg-amber-tint text-amber"
                }`}
              >
                {trapLabel}
              </span>
              <div className={`mono text-[10px] ${excluded || baselineTrapLabel === "silent" ? "text-faint" : "text-muted"}`}>
                baseline {baselineTrapLabel}
              </div>
            </div>
          ) : (
            <span className="text-faint">—</span>
          )}
        </td>
        <td className="px-3 py-3 text-right align-top">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggle();
            }}
            aria-expanded={open}
            aria-label={`${open ? "Hide" : "Show"} details for ${row.id}`}
            className="grid h-6 w-6 place-items-center rounded-md border border-line bg-card text-muted transition-colors hover:text-ink"
          >
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        </td>
      </tr>
      {open && (
        <tr className="border-b border-line/60 bg-paper/50">
          <td colSpan={7} className="px-4 py-4 sm:px-5">
            <RowDetails row={row} />
          </td>
        </tr>
      )}
    </>
  );
}

function MobileResultCard({ row, open, onToggle }: { row: EvalRow; open: boolean; onToggle: () => void }) {
  const excluded = isBaselineExcluded(row);
  const dupTrap = isDupTrap(row);
  const trapHandled = dupTrap ? row.proofsheet.flaggedDuplicates : row.proofsheet.correct;
  const trapLabel = dupTrap ? (row.proofsheet.flaggedDuplicates ? "flagged" : "not flagged") : row.proofsheet.correct ? "handled" : "missed";
  return (
    <div className="border-b border-line/60 last:border-b-0">
      <button type="button" onClick={onToggle} aria-expanded={open} className="block w-full px-4 py-3 text-left">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5">
            <span className="mono text-[11.5px] font-semibold text-ink">{row.id}</span>
            <span className="rounded-md border border-line bg-paper px-1.5 py-0.5 text-[10.5px] text-muted">{datasetLabel(row.dataset)}</span>
            {row.trap && (
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-line bg-amber-tint px-1.5 py-0.5 text-[10px] font-medium text-amber">
                <AlertTriangle className="h-2.5 w-2.5" /> Trap
              </span>
            )}
          </span>
          <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
        </div>
        <div className="mt-1.5 text-[12.5px] leading-snug text-ink-2">{row.question}</div>
        <div className="mono mt-1.5 text-[10.5px] text-muted">expected {formatValue(row.expected, "number")}</div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-line bg-paper/50 px-2.5 py-2">
            <div className="text-[10.5px] text-muted">ProofSheet</div>
            <div className="mt-1">
              <Verdict ok={row.proofsheet.correct} />
            </div>
            <div className="mono mt-1 text-[11px] text-ink">{proofValueLabel(row)}</div>
            {dedupedDiffers(row) && (
              <div className="mono mt-0.5 text-[10px] text-muted">de-duped {formatValue(row.proofsheet.dedupedValue as number, "number")}</div>
            )}
          </div>
          <div className="rounded-xl border border-line bg-paper/50 px-2.5 py-2">
            <div className="text-[10.5px] text-muted">Single-shot baseline</div>
            <div className="mt-1">
              <Verdict ok={row.baseline.correct} warn={excluded} failLabel={excluded ? "Excluded" : "Wrong"} />
            </div>
            <div className="mono mt-1 text-[11px] text-ink">{baselineValueLabel(row)}</div>
          </div>
        </div>
        {row.trap && (
          <div className="mono mt-2 flex flex-wrap items-center gap-2 text-[10px]">
            <span className={`rounded-md px-1.5 py-0.5 font-medium ${trapHandled ? "bg-green-tint text-green" : "bg-amber-tint text-amber"}`}>{trapLabel}</span>
            <span className="text-faint">baseline {excluded ? "excluded" : dupTrap ? (row.baseline.mentionsTrap ? "mentions" : "silent") : row.baseline.correct ? "handled" : "silent"}</span>
          </div>
        )}
      </button>
      {open && (
        <div className="border-t border-line bg-paper/50 px-4 py-4">
          <RowDetails row={row} />
        </div>
      )}
    </div>
  );
}

function RowDetails({ row }: { row: EvalRow }) {
  const excluded = isBaselineExcluded(row);
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div>
        <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-faint">Baseline reasoning</div>
        {excluded && (
          <p className="mt-1 text-[11.5px] font-medium text-amber">
            No parseable numeric answer after 3 attempts — excluded from baseline accuracy, not counted as wrong.
          </p>
        )}
        <p className="mt-1 text-[12px] leading-relaxed text-ink-2">{row.baseline.explanation || "No explanation returned."}</p>
        {row.baseline.model && row.baseline.model !== "—" && (
          <div className="mono mt-2 text-[10.5px] text-muted">served by {formatModelName(row.baseline.model)}</div>
        )}
      </div>
      <div>
        <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-faint">ProofSheet route</div>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {(row.proofsheet.models ?? []).length === 0 && <span className="text-[12px] text-muted">No model recorded.</span>}
          {(row.proofsheet.models ?? []).map((m) => (
            <span key={m} className="mono rounded-md border border-line bg-card px-2 py-0.5 text-[10.5px] text-ink-2">
              {formatModelName(m)}
            </span>
          ))}
        </div>
        <div className="mono mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-muted">
          <span>{row.proofsheet.calls} calls</span>
          <span>{formatCost(row.proofsheet.costUsd)}</span>
          <span>{row.proofsheet.grounded ? "grounded narrative" : "template fallback"}</span>
        </div>
        {row.proofsheet.error && (
          <p className="mt-2 break-words rounded-lg border border-red-line bg-red-tint px-2.5 py-1.5 text-[11.5px] text-red">{row.proofsheet.error}</p>
        )}
      </div>
      <div>
        <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-faint">Trap &amp; scenario</div>
        <p className="mt-1 text-[12px] leading-relaxed text-ink-2">{row.trap ?? "Not a trap question — a direct computation."}</p>
        {typeof row.proofsheet.dedupedValue === "number" && row.proofsheet.flaggedDuplicates && (
          <p className="mono mt-2 text-[10.5px] text-muted">
            recorded {typeof row.proofsheet.value === "number" ? formatValue(row.proofsheet.value, "number") : "—"} · de-duplicated{" "}
            {formatValue(row.proofsheet.dedupedValue, "number")}
          </p>
        )}
      </div>
    </div>
  );
}

function Verdict({
  ok,
  warn = false,
  okLabel = "Correct",
  failLabel = "Wrong",
}: {
  ok: boolean;
  warn?: boolean;
  okLabel?: string;
  failLabel?: string;
}) {
  const tone = ok ? "bg-green-tint text-green" : warn ? "bg-amber-tint text-amber" : "bg-red-tint text-red";
  return (
    <span className={`mono inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium ${tone}`}>
      {ok ? <Check className="h-3 w-3" /> : warn ? <AlertTriangle className="h-3 w-3" /> : <X className="h-3 w-3" />}
      {ok ? okLabel : failLabel}
    </span>
  );
}
