# ProofSheet

**Ask your spreadsheet anything. Every number comes with receipts.**

ProofSheet is an audit-grade spreadsheet analyst for finance ops and internal audit teams. Drop a messy CSV or XLSX, ask a question in plain English, and get an answer where:

- every number is **computed locally in your browser** (Python + pandas in a WebAssembly sandbox — your file never leaves the device),
- every figure is **traced to the source rows and the exact code** that produced it (click any number for its receipt),
- dirty data that changes the answer is **flagged and quantified, never silently guessed** — including a one-click *As recorded* vs *De-duplicated* comparison computed by running the same code on both versions of the file,
- the language model **never types a number**: the narrative only contains placeholders that are filled from computed facts and validated before display,
- every pipeline step is a separate **Fireworks Nexus Auto** call, with the served open-weight model, latency, tokens and cost shown in an audit trail.

Built for the **Fireworks Ultra-fast Buildathon** (Indie track · open-weight models only · Nexus Auto).

---

## Why it matters

- A 2024 literature review found errors in **94% of spreadsheets** used for business decisions; a 2026 survey of 1,003 US operations professionals found staff lose **3.6 hours per week** fixing spreadsheet mistakes (~22 workdays/year) and put the average cost of a significant spreadsheet error at **$4,315** (DOSS Research, as reported by [Aleph](https://www.getaleph.com/answers/spreadsheet-error-statistics) and [Tier2 Systems](https://tier2systems.com/en/blog/spreadsheet-fix-time-cost)).
- Pasting a CSV into a chatbot gives you a plausible number you must re-check. In our own eval on a real government spend file, a single-shot LLM answer missed the true total by **£479,826** and stayed silent about the duplicate rows inflating it.
- ProofSheet is built around one rule: **the model plans and writes code; the code computes; the user checks the receipts.**

## Live demo

- App: _add Vercel URL after deploy_
- Try the bundled **Defra spend · Mar 2024** sample (2,249 rows, 39 exact duplicate rows worth £3.29M / +0.8%) and ask *"What is the total Amount across all rows in this file?"*

## How it works

```
Browser (Next.js client)                                      Server (one route)
┌──────────────────────────────────────────────────────────┐  ┌──────────────────────────────┐
│ 1. parse.ts      CSV / XLSX → rows (+ original row id)    │  │ POST /api/nexus              │
│ 2. profiler.ts   deterministic data profile & flags       │  │  → Fireworks chat/completions│
│ 3. pipeline.ts                                            │  │    model: "auto"             │
│      plan   ──► Nexus Auto (JSON plan)                    │  │  ← content + served model    │
│      code   ──► Nexus Auto (pandas analyze(df))           │  │    header + usage + cost     │
│      run    ──► Pyodide sandbox (local pandas)            │  └──────────────────────────────┘
│      verify ──► contract checks + traceback self-repair   │
│      scenario ► same code on recorded vs de-duplicated df │
│      narrate ──► Nexus Auto, [[id]] placeholders only     │
│ 4. receipts / audit trail / route log / data tab          │
└──────────────────────────────────────────────────────────┘
```

### 1. Deterministic profiler (no model involved)

Runs in milliseconds on load: type inference, missing and sentinel values (`Not set`, `N/A`, `-`…), exact duplicate rows with amount impact, mixed date formats, negative amounts, and near-duplicate category variants (e.g. `Expense` vs `EXPENSE`). Flags are split into **material** and **info**, and each one links to the exact rows in the Data tab.

### 2. Nexus Auto pipeline (`lib/pipeline.ts`)

| Step | What it does | Output contract |
| --- | --- | --- |
| Plan | Restates the question, picks metric / group-by / filters / assumptions | strict JSON |
| Code | Writes a Python function `analyze(df)` using only pandas, numpy and the standard library | code only |
| Execute | Runs in Pyodide (Python 3.14 + pandas 3.0) inside the browser | structured result object |
| Verify | Validates the result shape, number types and row bounds | — |
| Repair | On a Python traceback or contract violation, feeds the error back and retries (max 2) | corrected code |
| Scenario | Re-runs the *same code* on the exact-duplicate-free copy of the file; compares headline values | no extra LLM call |
| Narrate | Writes 2–3 sentences where every figure is a `[[id]]` placeholder | strict JSON + validator |

Each step is a **separate** `auto` call, so Nexus Auto genuinely routes per step (in our runs `glm-5p3` handled planning and code while `deepseek-v4p1-flash-1214-ultrafast` handled code or narration, depending on the turn). The served model is read from the `X-Firerouter-Served-Model` response header and shown in the route bar and audit trail.

### 3. Why the numbers are trustworthy

- **Grounded narrative:** the narrator only receives computed facts with ids. Its text is rejected if it contains any digit, currency symbol or percent sign outside a `[[id]]` placeholder, or references a missing fact. One retry is allowed; otherwise the UI shows a deterministic template and labels it *Template fallback*.
- **Receipts:** every value chip opens a drawer with the source rows (row numbers match spreadsheet rows, header = row 1), the executed Python code, assumptions and the scenario used.
- **Materiality:** when exact duplicates move the headline by ≥0.5% (or any count), a banner quantifies the difference and offers *As recorded* vs *De-duplicated*. Both scenarios are computed, not estimated.
- **Audit trail:** route table (step, attempt, served model, latency, prompt/completion tokens, cost), analysis plan, executed code, computed result JSON, data-quality flags, and a downloadable Markdown report.

### 4. Privacy

The CSV/XLSX is parsed, profiled and computed entirely in the browser. Only the dataset **profile** (column names, types, missing counts, a few sample values), the question, generated code (for repair) and computed fact labels/values are sent through `/api/nexus` to Fireworks. No raw rows are uploaded. The API key lives only in the server route (`FIREWORKS_API_KEY`), never in the client bundle.

---

## Quickstart

Requirements: Node.js 22+ and a Fireworks API key from a Nexus account (model `auto`).

```bash
git clone <this repo> proofsheet && cd proofsheet
npm install                 # also copies the Pyodide runtime + pandas wheels into public/pyodide (gitignored)
cp .env.example .env.local  # then put your FIREWORKS_API_KEY in .env.local
npm run dev                 # http://localhost:3000
```

Production:

```bash
npm run build && npm start
```

Scripts:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local app (Next.js dev server) |
| `npm run build` / `npm start` | Production build / serve |
| `npm run smoke -- [file] "[question]"` | Run the full pipeline headless in Node (Pyodide + Nexus Auto) on a bundled dataset |
| `npm run eval` | Reproduce the evaluation table (17 questions, baseline vs ProofSheet) |

The first page load warms the local sandbox (Pyodide + pandas, ~20 MB served from `/pyodide/`); the landing page shows progress and the engine is ready before you finish reading it. `.env.local` is gitignored; never commit keys.

### Model & Nexus configuration

- Endpoint: `https://api.fireworks.ai/inference/v1/chat/completions` via `app/api/nexus/route.ts`.
- Model: **`auto`** only (Nexus Auto). No Anthropic or OpenAI credentials are configured, so Auto routes to Fireworks-hosted open-weight models only.
- Temperature 0.1 (plans/code/repair/narration), `max_tokens` 400–2,800 per step.
- Built with OpenCode connected to Nexus via `nexus opencode` (`~/.nexus/config.json` → `opencode.enabled = true`, model `auto`). The same Nexus account (`santhoshroyal-420a34`) powers the app at runtime, so Analytics → Usage reflects real app traffic.

---

## Evaluation

Method: 17 questions across three real, messy public datasets. Ground truth is computed deterministically by a reference pandas expression (`eval/questions.json`). The **baseline** is the same Nexus Auto model given the schema/profile and the first 20 rows, answering in one shot — the usual "paste your CSV into a chatbot" workflow. **ProofSheet** is the full pipeline above. Numeric answers pass if within 0.05% of ground truth.

{{EVAL_SUMMARY}}

Full table: [`eval/results.md`](eval/results.md) · raw: [`eval/results.json`](eval/results.json) · reproduce: `npm run eval`.

What the eval shows, and what it does not:

- ProofSheet matches the reference computation on every question because the number is computed by pandas, not generated as text. The interesting failures are in the baseline: wrong totals, wrong category values, and silence about duplicate rows.
- The eval is small (17 questions, 3 datasets) and the baseline is deliberately simple (one call, 20 sample rows). It is evidence that the workflow removes a failure mode, not a benchmark of open-weight models.
- Cost is higher for ProofSheet (3–4 calls vs 1); latency is ~4–6s per answer end-to-end, including local execution.

## Datasets (bundled, public)

| File | Source | Notes |
| --- | --- | --- |
| `public/datasets/defra-spend-march-2024.csv` | [Defra: spending over £25,000, March 2024](https://www.gov.uk/government/publications/defra-spending-over-25000-march-2024) · Open Government Licence v3.0 | 2,249 rows, 15 columns. Re-encoded UTF-8 from the original Windows-1252 file; values unchanged. 39 exact duplicate rows, 10 negative amounts, 53% missing contract numbers. |
| `public/datasets/hmt-spend-jan-2019.csv` | [HM Treasury: spending over £25,000, January 2019](https://www.gov.uk/government/publications/hm-treasury-spending-over-25000-january-2019) · Open Government Licence v3.0 | 58 rows, 9 columns, comma-formatted amounts. |
| `public/datasets/nyc311-sample.csv` | [NYC 311 Service Requests](https://data.cityofnewyork.us/Social-Services/311-Service-Requests-from-2010-to-Present/erm2-nwe9) · NYC Open Data | The 1,500 most recent requests as of 18 Dec 2026 (Socrata `$limit=1500&$order=created_date DESC`). 44 columns, many mostly empty. |

Upload your own CSV or XLSX with the dropzone; everything stays on your device.

## Limitations & failure modes (honest list)

- **Open-weight code generation can fail.** The pipeline validates the result contract and repairs Python errors with up to two retries, then surfaces the error with a retry button. Complex multi-step questions may still fail or need rephrasing.
- **Exact duplicates only.** The profiler detects rows that are identical across all columns; it does not fuzzy-match near-duplicates. Name variants are flagged (normalised case/punctuation/legal suffixes) but not merged automatically.
- **Scenario materiality threshold.** A duplicate comparison is shown when the headline moves ≥0.5% (or a count changes). Below that, the de-duplicated result is not displayed.
- **Date order.** Slash dates are parsed `dayfirst=True` when the profile says so (e.g. DD/MM/YYYY in UK government files); fully ambiguous slash dates could be misread. Mixed formats in one column are flagged.
- **Currency.** The report currency is selectable (GBP/USD/EUR) and only affects formatting — amounts are not converted.
- **Caps for legibility:** chart ≤ 15 points, table ≤ 50 rows, traced source rows ≤ 400, 4 KPIs.
- **Narration fallback:** if the model insists on typing a digit (often a year such as "March 2024"), the validator rejects it, retries once, and otherwise shows a deterministic template labelled *Template fallback*.
- **Sandbox, not a security boundary:** Pyodide runs locally and the prompts forbid I/O, but it is not a hardened sandbox for hostile code. The code comes from the model you configured, not from other users.
- **No persistence:** refreshing the page clears the loaded file and answers. The audit report can be exported as Markdown.

## Repository map

```
app/            layout, landing page, /api/nexus proxy
components/     Workspace, Landing, AnswerCard, ResultChart/Table, PipelineStepper,
                FlagsPanel, ReceiptsDrawer, AuditTrail, DataTable, RouteBar, Logo
lib/            types, parse (CSV/XLSX), profiler, prompts, pipeline, pyexec,
                pyodideRunner (browser), nodeRunner (scripts), nexusClient/nexusDirect,
                format, report, samples
eval/           questions.json, run.ts, results.json, results.md
scripts/        copy-pyodide.mjs, smoke.ts
public/         datasets/, pyodide/ (generated by postinstall, gitignored), eval-results.json
PLAN.md         product & engineering plan written before implementation
DEMO_SCRIPT.md  4-minute demo video script and shot list
```

## Build disclosure

ProofSheet is a new project started on 19 December 2026 during the build week. It was built with **OpenCode** routed through **Fireworks Nexus** (`nexus opencode`, model `auto`, open-weight models only). No starter template or prior codebase was used. Third-party open-source libraries: Next.js, React, Tailwind CSS, Geist fonts, Pyodide (Python 3.14 + pandas 3.0), PapaParse, SheetJS, Recharts, lucide-react, tsx. Dataset credits are listed above.

## License

Code: MIT (see `LICENSE`). Datasets remain under their own open licenses (OGL v3.0, NYC Open Data).
