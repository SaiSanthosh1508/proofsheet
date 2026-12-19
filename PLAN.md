# ProofSheet — Build Plan

> **Ask your spreadsheet anything. Every number comes with receipts.**

Fireworks Ultra-fast Buildathon · Indie track · open-weight models only · Nexus Auto · solo

---

## 1. Objective & constraints (verified)

| Item | Value |
|---|---|
| Deadline | Mon Dec 21, 04:59 UTC = **10:29 AM IST** (~40h from plan time) |
| Stream | Indie · open-weight only · Nexus Auto (`model: "auto"`) |
| Prizes in stream | $11K / $4K / $3K (3 podium spots, 12 across event) |
| Rubric | User value 40 · Technical execution 30 · Demo 25 · Docs 5 |
| Nexus proof | Account `santhoshroyal-420a34`; Analytics→Usage + Savings screenshots; usage note |
| Video | Human voice only, aim 4 min, hard stop 5 min; must include "My favorite feature about Fireworks Nexus is…" |
| Hard rule | New project built during build week; public GitHub repo; live URL optional (we ship one) |

Nexus API verified: `POST https://api.fireworks.ai/inference/v1/chat/completions`, `model: "auto"` → 200, served by `deepseek-v4p1-flash-1214-ultrafast` (header `X-Firerouter-Served-Model`), usage + cost in response body.

---

## 2. Product spec

**User:** finance ops / internal audit analysts answering questions on messy spend and transaction files.

**Pain (sourced):** 94% of business spreadsheets contain errors; 3.6 hrs/week/worker fixing spreadsheet mistakes (~22 workdays/yr); avg $4,315 per significant error. AI chat answers on data must be re-checked because the model types numbers it did not compute.

**One-liner:** Drop a messy CSV/XLSX. Ask in plain English. Every number is computed locally in your browser, traced to source rows, and dirty-data traps that change the answer are flagged — never guessed.

**Core loop**
1. Load dataset in browser (CSV via PapaParse, XLSX via SheetJS). Nothing is uploaded to our server.
2. Deterministic profiler runs instantly → data-quality flags + schema.
3. User asks a question (or picks a suggested one).
4. Pipeline (each step is a separate Nexus `auto` call, so Auto routes per-step):
   - **plan** → structured analysis plan (JSON)
   - **code** → Python/pandas `analyze(df)` function
   - **execute** → Pyodide (WASM Python + pandas) in browser
   - **verify** → shape + value checks; on failure **repair** (max 2) with traceback
   - **scenario** → re-run the same code on de-duplicated df; compare headline value
   - **narrate** → answer text with `[[id]]` placeholders only (no typed digits)
5. Render: grounded narrative with clickable value chips, headline KPI, KPI grid, chart, table.
6. **Receipts**: click any number → drawer with computed fact, source rows, executed code, assumptions.
7. **Scenario toggle**: when exact duplicates materially change the answer → "As recorded" vs "De-duplicated" (each computed, each narrated, cached).
8. **Audit trail** tab: flags, route table (served model, latency, tokens, cost per step), code, raw result JSON, assumptions, export `.md`.
9. **Route bar**: live proof of Nexus Auto routing (model per step, latency, cost).

**Out of scope (explicitly):** DB connectors, auth, collaboration, file formats beyond CSV/XLSX, free-form chat memory, write-back to files.

---

## 3. Why it scores (rubric → evidence)

- **User value 40%**: named user; cited pain; real public data demo (Defra spend file: 1,000 rows, 670 `Not set`, 9 exact dup rows, 6 negatives); live "duplicate payments found" moment; measured time saved; eval table vs naive LLM baseline.
- **Technical execution 30%**: deterministic local compute; model never types a number (placeholder + digit validator); verification assertions + traceback self-repair; dual-scenario materiality; privacy by architecture; honest limits.
- **Demo 25%**: real file → real finding → click a number → rows light up → toggle duplicates → answer changes; scripted to required points.
- **Docs 5%**: README (setup, architecture, `model: auto` config, eval reproduction, limitations, dataset credits); `PLAN.md`; eval artifacts.
- **Nexus required**: every step through `auto`; route log shows open models; real app traffic in Analytics/Savings.

---

## 4. Architecture

```
Browser (Next.js client)
 ┌──────────────────────────────────────────────────────────────┐
 │ parse.ts (CSV/XLSX → rows + __row)                           │
 │ profiler.ts (types, missing, sentinels, dup rows, variants,  │
 │              date formats, materiality) → flags + profile    │
 │ Workspace (state machine) ──► pipeline.ts                    │
 │      │  callModel ──► POST /api/nexus (server proxy)         │
 │      │  runPython ──► Pyodide (pandas) local sandbox         │
 │      └─ render Answer / Receipts / Audit / Data              │
 └──────────────────────────────────────────────────────────────┘
Server (Next.js route handler)
 /api/nexus → Fireworks https://api.fireworks.ai/inference/v1/chat/completions
              model "auto", key from FIREWORKS_API_KEY env (never shipped to client)
              returns { content, servedModel, usage, latencyMs }
```

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS v4 · Geist fonts · lucide-react · recharts · papaparse · xlsx · pyodide (npm, copied to `public/pyodide` by postinstall) · tsx for scripts.

**Deploy:** Vercel (`npx vercel --prod`) with `FIREWORKS_API_KEY` env. Fallback: local `next start` + demo recording.

---

## 5. Data model (`lib/types.ts`)

```ts
type Cell = string | number | null;
type Row = Record<string, Cell> & { __row: number }; // 0-based original data index

type ColType = 'number' | 'date' | 'text' | 'empty';
type ColumnProfile = {
  name: string; type: ColType; missing: number; sentinelMissing: number;
  distinct: number; samples: string[];
  numeric?: { min: number; max: number; sum: number; negatives: number };
  dateFormats?: { pattern: string; count: number }[];
  variants?: { normalized: string; raw: string[]; rows: number }[];
};
type Flag = {
  id: string; kind: 'duplicates' | 'missing' | 'date_formats' | 'variants' | 'negatives' | 'outliers';
  severity: 'material' | 'info'; title: string; detail: string;
  evidenceRows: number[]; // capped 200
  impact?: { amountColumn: string; amount: number; sharePct: number };
};
type Dataset = {
  id: string; name: string; sourceUrl?: string; license?: string;
  rows: Row[]; columns: string[]; profile: ColumnProfile[]; flags: Flag[];
  amountColumn?: string; currency: 'GBP' | 'USD' | 'EUR';
  dedupedRows: Row[]; // exact duplicates removed (first occurrence kept)
};

// Pipeline results
type ValueFormat = 'currency' | 'number' | 'percent' | 'text';
type Fact = { id: number; label: string; value: number | string; format: ValueFormat; formatted: string };
type ChartSpec = { type: 'bar' | 'line'; title: string; x_label: string; y_label: string;
  format: ValueFormat; data: { label: string; value: number }[] };
type TableSpec = { columns: { key: string; label: string; format: ValueFormat }[];
  rows: Record<string, string | number>[] };
type AnalysisResult = {
  headline: { label: string; value: number | string; format: ValueFormat };
  kpis: { label: string; value: number | string; format: ValueFormat }[];
  chart?: ChartSpec; table?: TableSpec;
  source_rows: number[]; assumptions: string[]; notes?: string;
};
type ScenarioResult = { result: AnalysisResult; facts: Fact[]; narrative: { text: string; factIds: number[] } };
type StepLog = { step: 'plan'|'code'|'repair'|'narrate'; attempt: number; model: string;
  latencyMs: number; promptTokens: number; completionTokens: number; costUsd: number; ok: boolean };
type Answer = {
  question: string; plan: Plan; code: string; codeAttempts: number;
  scenarios: { recorded: ScenarioResult; deduped?: ScenarioResult };
  materialDifference?: { pct: number; delta: number };
  steps: StepLog[]; totalMs: number;
};
```

---

## 6. Profiler rules (deterministic, TS)

- **Parsing:** CSV `header: true, skipEmptyLines: 'greedy'`; trim headers; preserve strings; add `__row` = data index. XLSX: first sheet → sheet_to_json with `raw: false` (strings).
- **Sentinel missing:** `""`, `not set`, `n/a`, `na`, `null`, `none`, `-`, `--`, `unknown`, `tbd`, `#n/a`.
- **Type inference:** number if ≥80% of non-missing parse after stripping `£$€,()` spaces; date if ≥80% match known patterns (`DD/MM/YYYY`, `MM/DD/YYYY` ambiguous→prefer DD/MM if any day>12 else flag ambiguity as info, `YYYY-MM-DD`, `DD-Mon-YY`, `DD-Mon-YYYY`, ISO timestamps); else text.
- **Duplicates:** exact equality on original columns. Flag `material` if rows exist; impact = sum(amount col of extra copies)/sum(amount col) if amount column exists. Evidence rows = indices of all copies (cap 200).
- **Date formats:** count per pattern; if >1 pattern in a date column → `material` flag listing counts; evidence rows of minority formats.
- **Missing:** count per column (incl. sentinels); `material` flag for amount/date/key-like columns with missing > 0 (detail includes `Not set` count if present).
- **Negatives:** numeric amount-like column with negative values → `info` flag (count + sum + evidence rows).
- **Variants:** text cols with 2..300 distinct → normalize (lowercase, strip punctuation, collapse spaces, strip legal suffixes ltd/limited/plc/llp/inc/llc/gmbh/co, `&`→`and`); collisions with ≥2 raw variants → `info` flag.
- **Amount column:** numeric column whose name matches `/amount|value|total|cost|price|spend|revenue|payment|salary|budget|gbp|usd|eur/i`, else numeric column with largest sum.
- **Currency:** explicit sample meta; else infer from `£/$/€` in cells/filename; default USD.
- **Prompt profile string:** compact schema (≤ ~2.5k chars): name, type, missing, samples (≤3, truncated 40 chars), date patterns, duplicates count, amount column, sentinel note.

---

## 7. Nexus pipeline (lib/pipeline.ts)

Every model call → `/api/nexus` → Fireworks `model: "auto"`, `temperature` low (0.1–0.2), JSON-only instructions. Parse JSON with fence-stripping fallback. All steps logged.

### 7.1 plan
- Input: schema/profile + question.
- Output JSON: `{ restated_question, metric, group_by: string[], filters: string[], time_range, assumptions: string[], data_quality_notes: string[] }`.
- Validation: object with required keys; fallback defaults on parse failure (still logged).

### 7.2 code
- Input: schema/profile (incl. exact column names, types, samples, sentinels, amount column, dup info) + plan + question.
- Output: **only** Python defining `analyze(df)`.
- Contract:
  - `df` is a pandas DataFrame; columns exactly as schema; `df.index` = original row numbers (`__row` column also present).
  - Allowed: pandas, numpy, stdlib (json, math, re, datetime). No file/network/os/subprocess.
  - Don't mutate df. Handle missing values (`pd.to_numeric(errors="coerce")`). Numbers must be native Python `float`/`int`.
  - Return dict: `headline {label, value, format}`, `kpis[{label,value,format}]` (0–4), optional `chart {type:'bar'|'line', title, x_label, y_label, format, data:[{label,value}]}` (≤15 points), optional `table {columns:[{key,label,format}], rows:[...]}` (≤50 rows), `source_rows: [int]` (sorted df.index values that contributed; cap 400), `assumptions: [str]`, `notes: str`.
  - Formats: `currency | number | percent | text`. Values raw numbers (no pre-formatting).
- **Execution wrapper (Python):**
  ```python
  import json, math, re, datetime
  import pandas as pd, numpy as np
  _rows = json.loads(PAYLOAD)
  df = pd.DataFrame(_rows)
  # user code defines analyze
  _res = analyze(df)
  print("<<<RESULT>>>" + json.dumps(_res, default=_json_default) + "<<<END>>>")
  ```
  `_json_default` converts numpy scalars/NaN→None. TS extracts between sentinels.
- **Verify (TS):** result is object; headline label/value present; formats valid; numbers finite (or text); chart/table shapes; `source_rows` ints within range. Failure → repair.

### 7.3 repair (max 2 attempts)
- Input: previous code + error (traceback truncated 1500 chars or validation message) + schema + plan.
- Output: full corrected `analyze(df)` code. Re-execute. Log each attempt.

### 7.4 scenarios
- Execute on `recorded` rows. If dataset has exact duplicates, execute same code on `dedupedRows`. Compare numeric headline values: `pct = (recorded - deduped)/|deduped| * 100`. If |pct| ≥ 0.5% (or any difference for count questions) → `materialDifference`. No extra LLM call.

### 7.5 facts + narrate
- Build facts from result: id 0 = headline; ids 1..n = kpis; plus top chart point / first table numeric cell if useful (≤ 8 facts). `formatted = formatValue(value, format, currency)`.
- Narrate input: question + facts (id, label, formatted) + profile flags titles + plan assumptions.
- Output JSON `{ "text": "..." }`. Rules: 2–3 short sentences, answer first; **every number must be a `[[id]]` placeholder** referencing a fact; never type digits/currency symbols for values; may say "rows" only via placeholder; no markdown.
- **Validator:** strip `[[n]]`; if `/\d/` remains → invalid; every id must exist; text must include ≥1 placeholder. Retry once with the validation error; then deterministic fallback: `"{headline.label}: {formatted}."` + first KPI sentence.
- Render: replace `[[id]]` with clickable chip components (formatted value, opens receipts).

### 7.6 Route log
Each call returns `servedModel` (`X-Firerouter-Served-Model` header, fallback body `model`), latency (client-measured), usage tokens, cost (`usage.cost` if present). Displayed in route bar + audit table. Total per answer.

---

## 8. API proxy (`app/api/nexus/route.ts`)

- `POST { messages, temperature?, max_tokens? }` → validate shape (≤ 12 messages, each content string ≤ 24k chars) → fetch Fireworks with `Authorization: Bearer ${FIREWORKS_API_KEY}`, body `{ model: 'auto', messages, temperature: 0.1, max_tokens: 2000, stream: false }`, 60s timeout.
- Response `{ content, servedModel, usage: { promptTokens, completionTokens, totalTokens, costUsd }, latencyMs }`.
- Errors: map upstream status + message; never leak key. `export const runtime = 'nodejs'; export const dynamic = 'force-dynamic'`.
- Local env: `.env.local` (gitignored) with `FIREWORKS_API_KEY=fw_...`.

---

## 9. UI/UX spec

**Visual system:** warm paper `#FAF8F4`, ink `#16150F`, muted `#6B675C`, hairline `#E6E1D6`, card `#FFFFFF`, verified green `#0B6B45` (+tint `#E7F3EC`), flag amber `#A45A0A` (+tint `#FBF1E3`), error red `#B3261E`. Geist Sans UI, Geist Mono for numbers/code/model names. Radius 12–16, subtle borders, no heavy shadows. Dense but calm; numbers are the hero.

**Landing (empty state):**
- Top bar: logo (cell + check glyph) ProofSheet · badge "Local compute · Nexus Auto" · GitHub.
- Hero: headline, subline, dropzone (drag/drop/click), sample dataset cards (Defra Mar 2024: 1,000+ rows · 9 dup rows · 670 `Not set`; HMT Jan 2019; NYC 311 sample) each with "known traps" badges and "Try →".
- Three-step strip: "Load → Ask → Check the receipts".

**Workspace:**
- Header: dataset chip (name · rows · cols · currency selector £/$/€) · tabs **Answer · Audit trail · Data** · "New file".
- Left rail (280px): dataset card, profile flags list (severity dot, title, detail, click → highlights rows in Data/Receipts), suggested questions (4, tailored to columns).
- Center: question composer (textarea + Ask button; ⌘↵); pipeline stepper (Profile ✓ · Plan [model chip] · Code [model] · Execute · Verify · Answer) with spinners and latency; answer card.
- Answer card: flag banner (amber) with scenario segmented toggle when materialDifference; narrative (large, inline value chips); headline KPI (big mono) + KPI grid; chart (recharts bar/line, emerald/ink, formatted tooltip/axis); table (sticky header, mono numbers, right-aligned); footer: "Computed in browser · verified against source rows · N receipts".
- Receipts drawer (right sheet): fact label + formatted value; source rows table (highlighted, capped, scroll, "Row N" = `__row + 2`); executed code with line numbers; assumptions; scenario used.
- Audit trail tab: flags, route table (step, attempt, model, latency, tokens, cost), plan JSON, final code, result JSON, assumptions, export report `.md`.
- Data tab: full table (virtualized/paged 100 rows), highlight evidence rows, search.
- Route bar (sticky bottom): "Nexus Auto · N calls · models used · total latency · total cost" + expandable route chips.
- Error/empty states: friendly inline errors with retry; "Pyodide loading" progress chip; disabled Ask until dataset + engine ready (or queue).

---

## 10. Eval plan

- **Datasets (public, real):**
  1. `defra-spend-march-2024.csv` — Defra spending over £25k, Mar 2024 (GOV.UK, OGL). ~1,000 rows, 15 cols.
  2. `hmt-spend-jan-2019.csv` — HM Treasury spending over £25k, Jan 2019 (GOV.UK, OGL). 58 rows, 9 cols.
  3. `nyc311-sample.csv` — NYC 311 service requests, latest 1,500 (NYC Open Data). 41 cols.
- **Questions:** 15–18 total (5–6 per dataset), each with deterministic ground truth computed by a reference script (`eval/reference.py` or TS) and stored in `eval/questions.json` as `{ dataset, question, expected: number|string, tolerance, trap? }`.
- **Baseline:** single-shot LLM: schema + first 25 CSV rows + question → JSON `{answer: number, explanation}` (same Nexus `auto`).
- **Metrics:** numeric accuracy (within 1% or exact), trap detection (did it flag/correctly handle duplicates/missing), latency, calls. Table in `eval/results.md`, `public/eval-results.json`, README, and video.
- **Reproduce:** `npm run eval` (tsx + pyodide in Node + .env.local key).

---

## 11. Repo layout

```
app/ layout.tsx page.tsx globals.css api/nexus/route.ts eval/page.tsx
components/ Landing.tsx Workspace.tsx PipelineStepper.tsx AnswerCard.tsx ValueChip.tsx
            ResultChart.tsx ResultTable.tsx ScenarioBanner.tsx ReceiptsDrawer.tsx
            AuditTrail.tsx DataTable.tsx RouteBar.tsx FlagsPanel.tsx Composer.tsx Logo.tsx
lib/ types.ts parse.ts profiler.ts format.ts prompts.ts nexus.ts pyodideRunner.ts pipeline.ts
     sampleDatasets.ts
eval/ run.ts questions.json results.md
public/ datasets/*.csv samples-meta.json pyodide/ (generated)
scripts/ copy-pyodide.mjs
PLAN.md README.md DEMO_SCRIPT.md
```

---

## 12. Build sequence & checkpoints

| # | Milestone | Done when |
|---|---|---|
| 1 | Scaffold + deps + `/api/nexus` | `next dev` renders; curl proxy returns content + servedModel |
| 2 | Datasets + profiler | Defra flags: 9 dup rows, `Not set`, negatives, variants; profile string ok |
| 3 | Core pipeline + Pyodide runner + smoke test (tsx) | Defra question returns grounded answer with receipts; repair path tested |
| 4 | Workspace UI (landing, answer, receipts, flags, route bar) | End-to-end in browser via bsk; screenshots |
| 5 | Scenario toggle + Audit tab + Data tab + export | Duplicates change answer; toggle works; audit shows route table |
| 6 | Eval harness + results | 15+ questions, baseline vs ProofSheet table generated |
| 7 | README + polish + deploy | Live URL works with env key; repo public |
| 8 | Proof screenshots + demo script + submission | Ready to submit Sunday evening IST |

**Cut line (if behind):** eval → 10 questions; XLSX upload → CSV only (keep sample XLSX? no); export .md → keep. Never cut: receipts, scenario toggle, route log, digit-grounding.

---

## 13. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Open-weight model code errors | Strict contract prompt + wrapper + validation + 2 repairs + fallback to simpler plan |
| Narrator types numbers | Placeholder contract + digit validator + retry + deterministic fallback |
| Pyodide cold start slow | Preload on landing; progress chip; pandas only (no openpyxl in Python) |
| Prompt too long / truncation | Compact profile ≤ 2.5k chars; sample values truncated |
| API key exposure | Server-side env only; `.env*` gitignored; never logged |
| Demo failure on stage | Sample datasets bundled locally; deterministic compute; retries; preloaded engine |
| Time | Cut line above; submit Sunday evening IST |

---

## 14. Submission checklist

- [ ] 180-char pitch: "Finance and audit teams paste messy spend files and ask questions in plain English. ProofSheet computes every number locally in the browser, traces it to source rows, and flags dirty data that changes the answer."
- [ ] Public GitHub repo + README + LICENSE (MIT) + dataset credits
- [ ] Live URL (Vercel)
- [ ] Demo video 4:00 (human voice): problem/user → what ProofSheet does → real run on Defra file (dup rows caught, toggle, receipts) → how Nexus used (route log, coding agent OpenCode, model `auto`) → eval numbers → "My favorite feature about Fireworks Nexus is…" → limits
- [ ] Nexus proof: Account ID `santhoshroyal-420a34`, Usage screenshot (dates/tokens/models), Savings screenshot (7d), usage note
- [ ] Social profiles (LinkedIn/X/Discord or mark none)
- [ ] "I'm ready to submit" + Submit (Sunday evening IST)
