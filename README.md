# ProofSheet

**Your AI said this about your data. Every number comes with receipts.**

ProofSheet is an audit-grade spreadsheet analyst for finance ops and internal audit teams. Drop a messy CSV or XLSX and use it two ways:

- **Audit an AI answer.** Paste any AI-generated answer about the file — or pull a live one-shot answer from Nexus Auto. ProofSheet extracts every numeric claim, writes pandas checks, recomputes each claim locally in the browser, and stamps it **Verified**, **Wrong** or **Unsupported** — with the claimed value, what the file actually says, the delta, the de-duplicated value when it matters, and a paper receipt (source rows + executed code).
- **Ask the file yourself.** Ask a question in plain English and get a grounded answer where every number is **computed locally in your browser** (Python + pandas in a WebAssembly sandbox — your file's rows never leave the device; only the column profile and a few sample values go to the model), every figure is **traced to the source rows and the exact code** that produced it, and dirty data that changes the answer is **flagged and quantified, never silently guessed** — including a one-click *As recorded* vs *De-duplicated* comparison computed by running the same code on both versions of the file.

In both modes the language model **never types a number**: the narrative only contains placeholders filled from computed facts and validated before display, and every step is a separate **Fireworks Nexus Auto** call with the served open-weight model, latency, tokens and cost shown in an audit trail.

Built for the **Fireworks Ultra-fast Buildathon** (Indie track · open-weight models only · Nexus Auto).

---

## Why it matters

- A 2024 literature review found errors in **94% of spreadsheets** used for business decisions; a 2026 survey of 1,003 US operations professionals found staff lose **3.6 hours per week** fixing spreadsheet mistakes (~22 workdays/year) and put the average cost of a significant spreadsheet error at **$4,315** (DOSS Research, as reported by [Aleph](https://www.getaleph.com/answers/spreadsheet-error-statistics) and [Tier2 Systems](https://tier2systems.com/en/blog/spreadsheet-fix-time-cost)).
- Pasting a CSV into a chatbot gives you a plausible number you must re-check. In our own eval on a real government spend file, a single-shot LLM answer was off by **£479,826** — even with the duplicate note in its prompt.
- ProofSheet is built around one rule: **the model plans and writes code; the code computes; the user checks the receipts.**

## Live demo

- App: **https://express-perseus-ma5xn6e.tmp.now** — Vercel production deployment (verified: `/`, `/eval`, `/pyodide/pyodide.js`, datasets, `/eval-results.json`, and `POST /api/nexus` all return 200)
- Eval report: **https://express-perseus-ma5xn6e.tmp.now/eval** — static report generated from `public/eval-results.json`
- Source: **https://github.com/santhosh-latentforce/proofsheet**
- **Audit mode:** load the bundled **Defra spend · Mar 2024** sample (2,249 rows, 39 exact duplicate rows worth £3.29M / +0.8%), switch the composer to **Audit an AI answer**, and click **Try a sample AI answer** (or **Get a live AI answer to audit**).
- **Ask mode:** on the same sample, ask *"What is the total Amount across all rows in this file?"*

## Screenshots — Audit Terminal UI

Dark obsidian canvas, lime `#c8f560` + mint `#3ef0a8` accents, amber discrepancy banner, Instrument Serif accents, and a warm **paper receipt** drawer for source rows and executed code. All captures are 1440×900 from the running app (`docs/screenshots/`).

| | |
| --- | --- |
| ![Landing](docs/screenshots/13-landing-audited.png) **Landing** — audited specimen on a paper receipt: AI said £410,812,523.75, the file computes £411,292,350.00, ✗ WRONG by £479,826 | ![Audit mode — sample](docs/screenshots/10-audit-mode-sample.png) **Audit mode (sample answer)** — 3 of 8 claims don't hold up: 5 verified, 2 wrong, 1 unsupported; WRONG total with delta and de-duplicated value |
| ![Audit mode — live](docs/screenshots/11-audit-mode-live.png) **Audit mode (live one-shot answer)** — a live Nexus Auto answer audited to 5 verified / 1 wrong; the wrong claim is the headline total | ![Audit receipt](docs/screenshots/12-audit-receipt.png) **Audit receipt** — paper receipt for a wrong claim: computed value £411,292,350.00, source rows, executed code |
| ![As recorded](docs/screenshots/04-answer-recorded.png) **Ask mode — as recorded** — ledger discrepancy banner (+£3,286,500.19 / +0.8%), grounded lime chips, £411,292,350 | ![De-duplicated](docs/screenshots/05-answer-deduped.png) **Ask mode — de-duplicated** — same code on the de-duplicated file: £408,005,849.81, 2,210 rows, £184,618.03 average |
| ![Receipt](docs/screenshots/06-receipt-drawer.png) **Ask receipt** — paper drawer with traced source rows, basis, and the executed pandas code | ![Audit trail](docs/screenshots/07-audit-trail.png) **Audit trail** — Nexus Auto route table (served model, tokens, cost, status), plan, code, result JSON |
| ![Eval](docs/screenshots/08-eval.png) **Eval** — `/eval` report: 18/18 vs 13/17 answered, traps 4/4 vs 2/3, 4.05s vs 7.89s | ![Data](docs/screenshots/09-data-flags.png) **Data** — flag details with the duplicate rows highlighted (`Highlighted only · 64`) |

More captures: [`01-landing.png`](docs/screenshots/01-landing.png) (earlier Ask-mode landing), [`02-workspace-flags.png`](docs/screenshots/02-workspace-flags.png) (deterministic flags before any model call), [`03-pipeline-running.png`](docs/screenshots/03-pipeline-running.png) (Ask-mode stepper mid-run).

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

Audit mode (`lib/claims.ts`) shares the same proxy, profiler and Pyodide sandbox:

```
AI answer text ─► extract claims (Nexus Auto, strict JSON)
               ─► check_claims(df) (Nexus Auto, pandas code)
               ─► run locally in Pyodide ─► verify contract / repair (max 2)
               ─► re-run same checks on de-duplicated copy
               ─► stamp Verified / Wrong / Unsupported + paper receipt + audit route
```

### 1. Deterministic profiler (no model involved)

Runs in milliseconds on load: type inference, missing and sentinel values (`Not set`, `N/A`, `-`…), exact duplicate rows with amount impact, mixed date formats, negative amounts, near-duplicate category variants (e.g. `Expense` vs `EXPENSE`), and three **integrity checks** for silent failures: row counts sitting exactly on the legacy `.xls` (65,536) or `.xlsx` (1,048,576) row limit, header rows repeated inside the data, and a stated `Total` / `Grand Total` row that does not reconcile with the other rows. Flags are split into **material** and **info**; material flags stay expanded and each flag links to the exact rows in the Data tab.

### 2. Ask mode — grounded answers (`lib/pipeline.ts`)

| Step | What it does | Output contract |
| --- | --- | --- |
| Plan | Restates the question, picks metric / group-by / filters / assumptions | strict JSON |
| Code | Writes a Python function `analyze(df)` using only pandas, numpy and the standard library | code only |
| Execute | Runs in Pyodide (Python 3.14 + pandas 3.0) inside the browser | structured result object |
| Verify | Validates the result shape, number types and row bounds | — |
| Repair | On a Python traceback or contract violation, feeds the error back and retries (max 2) | corrected code |
| Scenario | Re-runs the *same code* on the exact-duplicate-free copy of the file; compares headline values | no extra LLM call |
| Narrate | Writes 2–3 sentences where every figure is a `[[id]]` placeholder | strict JSON + validator |

Each step is a **separate** `auto` call, so Nexus Auto genuinely routes per step (in the frozen eval run it served `deepseek-v4p1-flash-1214-ultrafast` for 18 of the 19 ProofSheet steps and `glm-5p3` for one). The served model is read from the `X-Firerouter-Served-Model` response header and shown in the route bar and audit trail.

### 3. Audit mode — verify any AI answer (`lib/claims.ts`)

Paste any AI-generated answer about the file, or click **Get a live AI answer to audit** (one-shot Nexus Auto call with the profile + 20 sample rows, no code execution — the usual "ask a chatbot about my CSV" workflow). Then:

| Step | What it does | Output contract |
| --- | --- | --- |
| Extract claims | Nexus Auto reads the answer and lists every quantitative claim (totals, subtotals, averages, counts, percentages, largest/smallest values, differences) | strict JSON `{claims: [{id, text, quantity, value, format}]}` |
| Write checks | Nexus Auto writes `check_claims(df)` using pandas, numpy and the standard library | code only |
| Execute | Runs in Pyodide locally — `df` contains only the real data columns (no `__row`), so `df.duplicated()` works on the file's own columns | list of `{id, computed, explanation, source_rows}` |
| Verify / repair | Same contract checks and traceback repair loop as Ask mode (max 2 attempts) | corrected code |
| De-duplicated | The same check code runs on the exact-duplicate-free copy; a wrong claim shows the de-duplicated value when it differs | no extra LLM call |
| Stamp verdict | **Verified** when `\|claimed − computed\| ≤ max(0.5, 0.1% of computed)`; **Wrong** otherwise; **Unsupported** when the check cannot compute the claim from the file | verdict header + counts + per-claim receipt |

Each claim card shows the quoted claim, how it was computed, **claimed** vs **file says**, the signed delta and percent, the de-duplicated value when it matters, the source-row count, and a **Receipt** button that opens the paper drawer with the rows and the executed verification code. The verdict header summarises e.g. *"3 of 8 claims don't hold up: 2 wrong, 1 unsupported"* and names the biggest miss. The Audit trail tab keeps the audit route (served model, latency, tokens, cost per call) and the verification code. If claim extraction returns no claims, a deterministic regex fallback pulls the numbers straight from the answer text.

### 4. Why the numbers are trustworthy

- **Grounded narrative:** the narrator only receives computed facts with ids. Its text is rejected if it contains any digit, currency symbol or percent sign outside a `[[id]]` placeholder, or references a missing fact. One retry is allowed; otherwise the UI shows a deterministic template and labels it *Template fallback*.
- **Receipts:** every value chip opens a drawer with the source rows (row numbers match spreadsheet rows, header = row 1), the executed Python code, assumptions and the scenario used.
- **Materiality:** when exact duplicates move the headline by ≥0.5% (or any count), a banner quantifies the difference and offers *As recorded* vs *De-duplicated*. Both scenarios are computed, not estimated.
- **Audit trail:** route table (step, attempt, served model, latency, prompt/completion tokens, cost), analysis plan, executed code, computed result JSON, data-quality flags, and a downloadable Markdown report.

### 5. Privacy

The CSV/XLSX is parsed, profiled and computed entirely in the browser. Only the dataset **profile** (column names, types, missing counts, a few sample values), the question, generated code (for repair) and computed fact labels/values are sent through `/api/nexus` to Fireworks. No raw rows are uploaded. The API key lives only in the server route (`FIREWORKS_API_KEY`), never in the client bundle.

The evaluation baseline is separate from the product: `eval/run.ts` sends the full CSV to Nexus directly from the eval script (the "paste your CSV into a chatbot" workflow). The app itself never uploads raw rows.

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
| `npx tsx scripts/audit-smoke.ts "[optional AI answer]"` | Run Audit mode headless in Node on the Defra sample (extract claims → `check_claims(df)` → verdict) |
| `npm run eval` | Reproduce the evaluation table (18 questions, baseline vs ProofSheet) |
| `npm test` | Unit tests (27, Node test runner via tsx): profiler + integrity checks, result/narrative validators, claim parsing and verdict tolerance, CSV parsing, formatting |


The first page load warms the local sandbox (Pyodide + pandas, ~20 MB served from `/pyodide/`); the landing page shows progress and the engine is ready before you finish reading it. `.env.local` is gitignored; never commit keys.

### Model & Nexus configuration

- Endpoint: `https://api.fireworks.ai/inference/v1/chat/completions` via `app/api/nexus/route.ts`.
- Model: **`auto`** only (Nexus Auto). No Anthropic or OpenAI credentials are configured, so Auto routes to Fireworks-hosted open-weight models only.
- Temperature 0.1 (plans/code/repair/narration), `max_tokens` 400–2,800 per step.
- Built with OpenCode connected to Nexus via `nexus opencode` (`~/.nexus/config.json` → `opencode.enabled = true`, model `auto`). The same Nexus account (`santhoshroyal-420a34`) powers the app at runtime, so Analytics → Usage reflects real app traffic.

---

## Evaluation

Method: 18 questions across three real, messy public datasets, 5 of them trap questions (D1, D2, D3, D8 duplicate-sensitive on the Defra file; N4 missing-data on NYC 311). Ground truth is computed deterministically by a reference pandas expression (`eval/questions.json`). The **baseline** is the same Nexus Auto model given the **full CSV** (every row), the dataset profile — including the duplicate-impact note ("Duplicate copies add £3,286,500.19 … 0.8%") — and up to three attempts with backoff, nudged to JSON if it answers in prose. It answers in one shot with no code execution: the usual "paste your CSV into a chatbot" workflow. Questions where it produced no parseable numeric answer after three attempts are **excluded** from the baseline denominator, not counted as wrong. **ProofSheet** is the full pipeline above, scored on the recorded headline only (KPIs or table cells do not count as substitutes). Numeric answers pass if within 0.05% of ground truth. Frozen run: `2026-12-19T08:08:00.914Z` (`public/eval-results.json`).

| Metric | ProofSheet | Single-shot baseline |
| --- | ---: | ---: |
| Numeric accuracy (headline within 0.05%) | **18/18** | 13/17 answered (1 excluded) |
| Duplicate traps surfaced | **4/4** (material difference flagged) | 2/3 answered (mentioned duplicates) |
| All traps handled | **5/5** | 3/4 answered |
| Narratives with zero typed digits | **18/18** | n/a |
| Average end-to-end latency | 4051 ms (4.1s, 3–4 calls) | 7891 ms (1–3 calls, full CSV prompt) |
| Total cost for all 18 questions | $0.0419 | not tracked |

The one excluded baseline question (D2) produced no parseable answer after three attempts — its reasoning hit the `max_tokens` cap. Every other baseline answer was graded: 13 correct, 4 wrong (D1, D4, D8, H5).

Served models on ProofSheet steps: `deepseek-v4p1-flash-1214-ultrafast` ×18, `glm-5p3` ×1. Baseline: `deepseek-v4p1-flash-1214-ultrafast` ×17. Every served model is a Fireworks-hosted open-weight model (the track is open-weight only).

| ID | Dataset | Question | Expected | ProofSheet | Baseline | ProofSheet ms | Baseline ms |
| --- | --- | --- | ---: | --- | --- | ---: | ---: |
| D1 ⚠️ | defra | What is the total Amount across all rows in this file? | 411,292,350 | ✅ 411,292,350 | ❌ 410,812,523.75 | 4706 | 2599 |
| D2 ⚠️ | defra | Which entity spent the most, and how much was it? | 253,646,584.24 | ✅ 253,646,584.24 | — excluded (no parseable answer) | 4495 | 34260 |
| D3 ⚠️ | defra | How many rows are in this file? | 2,249 | ✅ 2,249 | ✅ 2,249 | 4384 | 2330 |
| D4 | defra | Which Expense Type has the highest total Amount? | 42,992,225.42 | ✅ 42,992,225.42 | ❌ non-numeric answer | 3820 | 3997 |
| D5 | defra | How much was spent in total with the supplier MICHELMORES LLP? | 16,945,752 | ✅ 16,945,752 | ✅ 16,945,752 | 3998 | 2980 |
| D6 | defra | What is the sum of all negative Amount values? | -13,883,343.94 | ✅ -13,883,343.94 | ✅ -13,883,343.94 | 3883 | 1938 |
| D7 | defra | What was the largest single payment (maximum Amount), and who received it? | 20,376,695 | ✅ 20,376,695 | ✅ 20,376,695 | 4954 | 2144 |
| D8 ⚠️ | defra | What is the average Amount per row? | 182,877.88 | ✅ 182,877.88 | ❌ 182,665 | 4813 | 2550 |
| H1 | hmt | What is the total Amount across all rows? | 15,598,956.52 | ✅ 15,598,956.52 | ✅ 15,598,956.52 | 3613 | 1296 |
| H2 | hmt | Which entity spent the most, and how much was it? | 14,046,791.26 | ✅ 14,046,791.26 | ✅ 14,046,791.26 | 3436 | 1731 |
| H3 | hmt | How many payments are listed in this file? | 58 | ✅ 58 | ✅ 58 | 5624 | 863 |
| H4 | hmt | What was the largest single payment, and who received it? | 5,100,000 | ✅ 5,100,000 | ✅ 5,100,000 | 3886 | 952 |
| H5 | hmt | Which Account Code Description has the highest total Amount? | 5,100,000 | ✅ 5,100,000 | ❌ non-numeric answer | 3368 | 1158 |
| N1 | nyc311 | How many requests does the most common complaint type have? | 293 | ✅ 293 | ✅ 293 | 3748 | 39004 |
| N2 | nyc311 | How many requests are from the borough of BROOKLYN? | 480 | ✅ 480 | ✅ 480 | 3517 | 12641 |
| N3 | nyc311 | How many requests is the agency NYPD handling? | 819 | ✅ 819 | ✅ 819 | 3496 | 36794 |
| N4 ⚠️ | nyc311 | How many requests have no closed_date (missing)? | 983 | ✅ 983 | ✅ 983 | 3865 | 2789 |
| N5 | nyc311 | How many distinct complaint types are in this file? | 77 | ✅ 77 | ✅ 77 | 3304 | 18384 |

⚠️ = trap question (4 duplicate-sensitive on Defra: D1, D2, D3, D8; 1 missing-data on NYC 311: N4).

Duplicate traps in detail: D1 mentions duplicates yet still reports £410,812,523.75 — wrong by £479,826; D3 reports 2,249 rows correctly but stays silent that de-duplicating gives 2,210; D8 mentions duplicates and still gives £182,665 instead of £182,877.88; D2 produced no parseable answer and is excluded.

Full table: [`eval/results.md`](eval/results.md) · raw: [`eval/results.json`](eval/results.json) · frozen results: [`public/eval-results.json`](public/eval-results.json) · reproduce: `npm run eval`.

What the eval shows, and what it does not:

- ProofSheet matched the reference computation on all 18 questions because the number is computed by pandas, not generated as text; all 18 narratives were grounded (zero typed digits).
- The baseline — same Nexus Auto model, full CSV, duplicate note, three attempts — still missed the duplicate-inflated total (D1: off by £479,826), got the average wrong (D8: £182,665 vs £182,877.88), and returned non-numeric answers on D4 and H5. One question (D2) produced no parseable answer after three attempts and is excluded from the baseline denominator, not counted as wrong.
- The eval is small (18 questions, 3 datasets) and the baseline is one shot with no code execution. It is evidence that the workflow removes a failure mode, not a benchmark of open-weight models.
- Cost is higher for ProofSheet (3–4 calls vs 1–3); latency is ~4–6s per answer end-to-end, including local execution. Baseline total cost is not tracked.
- An interactive version of this table is served by the app at `/eval` (`app/eval/page.tsx`).

### Audit mode — verified runs

Two verified runs on the bundled **Defra spend · Mar 2024** file (2,249 rows, 39 exact duplicate rows):

| Run | AI answer audited | Verdict | Detail |
| --- | --- | --- | --- |
| **Sample answer** (bundled in `lib/samples.ts`) | "…totals £410,812,523.75 across 2,249 rows. The average Amount per row was £182,665.00 … spending grew 4.2% year on year." | **3 of 8 claims don't hold up** — 5 verified, 2 wrong, 1 unsupported | Total: claimed £410,812,523.75 vs file £411,292,350.00 → −£479,826.25 (−0.12%); de-duplicated £408,005,849.81. Average: claimed £182,665.00 vs £182,877.88 → −£212.88 (−0.12%); de-duplicated £184,618.03. Unsupported: "spending grew 4.2% year on year" cannot be derived from this file. Verified: 2,249 rows, 10 negative rows, −£13,883,343.94, £20,376,695 largest payment, 39 duplicate rows. |
| **Live one-shot answer** (Nexus Auto, profile + 20 sample rows, one call) | Model answered "…approximately £410,812,524 … includes 39 duplicate rows …" | **1 of 6 claims don't hold up** — 5 verified, 1 wrong, 0 unsupported | End-to-end 3.23 s, 2 Nexus calls (extract claims → check), served `deepseek-v4p1-flash-1214-ultrafast`. The wrong claim is the headline total: claimed £410,812,524 vs file £411,292,350 → −£479,826 (−0.12%); de-duplicated £408,005,849.81. Verified: 2,249 rows, 39 duplicate rows adding £3,286,500.19, 10 negative amounts, −£13,883,343.94. |

The same wrong total appears in the frozen Ask-mode evaluation above: the single-shot baseline was told about the duplicate impact and still answered £410,812,523.75 (D1). Audit mode turns that failure into a graded claim with a receipt.

## Datasets (bundled, public)

| File | Source | Notes |
| --- | --- | --- |
| `public/datasets/defra-spend-march-2024.csv` | [Defra: spending over £25,000, March 2024](https://www.gov.uk/government/publications/defra-spending-over-25000-march-2024) · Open Government Licence v3.0 | 2,249 rows, 15 columns. Re-encoded UTF-8 from the original Windows-1252 file; values unchanged. 39 exact duplicate rows, 10 negative amounts, 53% missing contract numbers. |
| `public/datasets/hmt-spend-jan-2019.csv` | [HM Treasury: spending over £25,000, January 2019](https://www.gov.uk/government/publications/hm-treasury-spending-over-25000-january-2019) · Open Government Licence v3.0 | 58 rows, 9 columns, comma-formatted amounts. |
| `public/datasets/nyc311-sample.csv` | [NYC 311 Service Requests](https://data.cityofnewyork.us/Social-Services/311-Service-Requests-from-2010-to-Present/erm2-nwe9) · NYC Open Data | The 1,500 most recent requests as of 18 Dec 2026 (Socrata `$limit=1500&$order=created_date DESC`). 44 columns, many mostly empty. |

Upload your own CSV or XLSX with the dropzone; everything stays on your device.

## Limitations & failure modes (honest list)

- **Open-weight code generation can fail.** Both Ask mode and Audit mode validate their result contracts and repair Python errors with up to two retries, then surface the error with a retry button. Complex multi-step questions may still fail or need rephrasing.
- **Audit mode grades numeric claims only.** Qualitative assertions (causes, recommendations, "this is risky") and non-numeric statements are not graded — only the quantities extracted from the answer are recomputed. An answer with no numeric claims returns "No numeric claims were found".
- **Audit verdict tolerance and Unsupported.** A claim is **Verified** when `|claimed − computed| ≤ max(0.5, 0.1% of computed)`, otherwise **Wrong**; a claim the check code cannot compute from the file (external facts, forecasts, unmatched columns) is stamped **Unsupported** rather than guessed. Percentages are compared in percentage points, and "approximately X" answers are graded on the stated number.
- **The live one-shot answer is deliberately one call** with the profile and 20 sample rows — the usual "ask a chatbot about my CSV" workflow — so it can miss the same way the eval baseline did; the audit is what catches it.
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
app/            layout, landing page, /api/nexus proxy, /eval (static evaluation report)
components/     Workspace, Landing, AnswerCard, AuditCard (audit verdict + claims),
                ResultChart/Table, PipelineStepper, FlagsPanel, ReceiptsDrawer,
                AuditTrail, DataTable, RouteBar, Logo
lib/            types, parse (CSV/XLSX), profiler, prompts, pipeline (Ask mode),
                claims (Audit mode: claim extraction, check_claims, verdicts), pyexec,
                pyodideRunner (browser), nodeRunner (scripts), nexusClient/nexusDirect,
                format, report, samples
eval/           questions.json, run.ts, results.json, results.md
tests/          unit tests (node:test + tsx): profiler.test.ts, pipeline.test.ts, format.test.ts
scripts/        copy-pyodide.mjs, smoke.ts, audit-smoke.ts
public/         datasets/, pyodide/ (generated by postinstall, gitignored), eval-results.json
docs/           SUBMISSION.md (submission packet), screenshots/
PLAN.md         product & engineering plan written before implementation
DEMO_SCRIPT.md  4-minute demo video script and shot list
QA.md           adversarial QA pass: repros, fixes, pre-submission gates
```

## Build disclosure

ProofSheet is a new project started on 19 December 2026 during the build week. It was built with **OpenCode** routed through **Fireworks Nexus** (`nexus opencode`, model `auto`, open-weight models only). No starter template or prior codebase was used. Third-party open-source libraries: Next.js, React, Tailwind CSS, Geist fonts, Pyodide (Python 3.14 + pandas 3.0), PapaParse, SheetJS, Recharts, lucide-react, tsx. Dataset credits are listed above.

## License

Code: MIT (see `LICENSE`). Datasets remain under their own open licenses (OGL v3.0, NYC Open Data).
