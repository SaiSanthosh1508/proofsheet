# QA.md — adversarial QA pass

By: `ses_d72ba5d3fffeVTCj1ZjybjTkbV` (teammate) · 19 Dec 2026
Scope: live dev server `http://localhost:3000`, headless Chromium via `bsk` (1200×702 desktop + iPhone 14 emulation), curl against `/api/nexus`, source read of `lib/`, `components/`, `eval/`, `README.md`.
I edited only my own files (`app/eval/*`, `DEMO_SCRIPT.md`, `QA.md`). **Nothing in `lib/`, `components/`, `app/api`, `app/page.tsx`, `eval/`, `scripts/`, `package.json`, `.env*`, `public/datasets`, `public/eval-results.json` was touched.** Fixes below are for the owner of those files.

---

## 0. TL;DR — what must happen before submission

| # | Severity | Finding | Owner |
| --- | --- | --- | --- |
| P1-1 | Blocker | **Eval numbers are still moving** (baseline re-runs changed 10/12 → 9/13 between 08:02 and 08:05 UTC). Freeze one run, then update README, landing strip, DEMO_SCRIPT, SUBMISSION.md, video from that single run. | other session |
| P1-2 | Blocker | **Public repo is stale**: `origin/main` has only the initial commit `3081874`; 12 modified/untracked files (eval page, DEMO_SCRIPT, README, eval results, Landing/Workspace, docs, pipeline fix) are uncommitted/unpushed. `git status` → 12 entries. | other session |
| P1-3 | Blocker | **README + landing strip contain now-false or stale claims** (see §2). | other session (I can tighten README once eval is frozen — say go) |
| P2-1 | High | Currency switch leaves profiler flags (left rail + audit trail) in the old currency. | other session |
| P2-2 | High | Mobile workspace: no New file/dataset chip in header, tabs wrap, composer/answer sit below the whole rail (flags + duplicate suggested questions). | other session |
| P2-3 | Medium | Audit trail route table overflows at 1200px — STATUS column needs horizontal scroll. | other session |
| P2-4 | Medium | Route table shows two `Ground answer · attempt 1` rows (recorded + de-duplicated narration) with no way to tell them apart. | other session |
| P3-1…5 | Polish | Currency trailing-zero inconsistency, pluralisation grammar, "400 rows traced" cap wording, privacy wording, eval attempt-count wording. | other session |

No P0 crash, data-loss, security, or key-leak defects found. All core flows worked.

---

## 1. Verified working (evidence)

Desktop 1200×702, clean console and zero non-2xx network responses across all flows.

| Flow | Result |
| --- | --- |
| Landing → sandbox warm | `Local Python sandbox ready`; Pyodide + pandas wheels 200; no console errors. |
| Defra sample load | 2,249 rows × 15 cols; 1 material + 6 info flags; duplicate flag: 39 extra copies, 25 groups, +£3,286,500.19 (0.8%), "View 64 rows". |
| Defra suggested question ("total Amount…") | ~4–8s; grounded narrative with 3 inline chips (`£411,292,350`, `2,249`, `-£13,883,343.94`); badge *Every figure computed*; KPI tiles; chart; method notes; route bar. |
| Duplicate scenario toggle | Banner *Duplicates change this answer +£3,286,500.19 (+0.8%)*; switching to De-duplicated changes headline to `£408,005,849.81`, narrative chips to `£408,005,849.81 / 2,210 / -£13,883,343.94 / 10`, KPI tiles to `2,210`, `£184,618.03`, `10`. Switching back works. |
| Receipt drawer | Opens from chip; shows 400 traced source rows with spreadsheet row numbers (Row 2 = first data row), executed code, assumptions, footer "Computed in this browser on 2,249 rows." Closes via X. |
| Data tab + flag highlight | Clicking duplicate flag switches to Data, shows amber detail banner, "Highlighted only · 64" toggle, "Clear". |
| Audit trail tab | End-to-end, calls, cost, code runs; route table (step, attempt, served model, latency, prompt/completion tokens, cost, status); plan; deterministic profile; executed code; result JSON; Export .md button. |
| HMT sample (58 rows, comma amounts) | Loads; name-variant flag (`Hmt Suspense` vs `HMT Suspense`); total question → `£15,598,956.52` correct, grounded narrative, no repair. |
| NYC 311 sample (1,500 rows, 44 cols) | Loads; 1 material + 4 info flags; "Which complaint type has the most requests?" → `Noise - Residential 293`, grounded narrative, bar chart, top-10 table. |
| Upload `messy.csv` (BOM, quoted commas, multiline cell, `£`, `(500.00)` negative, `Not set`, mixed dates, duplicate rows, variants) | Parsed correctly: 6 rows; 2 material + 3 info flags (2 exact dup rows +£2,469 / 39.8%, mixed date formats, 2 missing Contract Ref, 1 negative -£500, Acme variants). Total question → `£6,203.49` (matches hand calc 3×1234.50 − 500 + 2000 + 999.99), grounded, duplicate scenario 6 → 4 rows. |
| Upload `real.xlsx` (generated via SheetJS) | Loads 4 rows × 4 cols; flags dup, missing `Not set` amount, negative; total → `$2,800.5` (1,500.25×2 − 200), excludes missing row, grounded, duplicate scenario 4 → 3. |
| Upload edge cases | `empty.csv` (0 bytes), `header-only.csv`, `bad.xlsx` (garbage bytes) each show a friendly inline error on landing (`Could not read <file>: That file looks empty — no header row or data rows found.`), stay on landing, no crash. |
| `/api/nexus` validation | invalid JSON → 400; `{}` → 400; 13 messages → 400; 24,001-char content → 400; role `tool` → 400; GET → 405. |
| Key hygiene | `grep -rl "FIREWORKS_API_KEY\|fw_" .next/static` → no matches; `.env.local` untracked; only `.env.example` tracked. |
| `/eval` page | Loads results from `/eval-results.json`; missing-file state shows "still being generated" card; numbers match `eval/results.md`; 5 filter tabs; row expand shows baseline reasoning, ProofSheet route, trap/scenario; mobile (<768px) switches from the wide table to stacked result cards with tap-to-expand (verified in iPhone 14 emulation). |

---

## 2. P1 findings (blockers for submission)

### P1-1 · Eval numbers keep changing
`public/eval-results.json` / `eval/results.md` were rewritten at 08:02:06 UTC and again at 08:05:04 UTC by `tsx eval/run.ts --baseline-only`:

| Run (UTC) | Baseline | Excluded | Dup traps (base) | All traps (base) | Avg baseline |
| --- | --- | --- | --- | --- | --- |
| 07:54 | 5/18 | 0 | 3/4 | 4/5 | 1.78s |
| 08:02 | 10/12 | 6 | 2/3 | 3/4 | 2.00s |
| 08:05 | 9/13 | 5 | 2/3 | 3/4 | 2.10s |

- The `/eval` page reads the file live and already reflects whichever run is current (it computes excluded rows, trap denominators and "answered" baselines from the rows — it matched all three runs).
- `README.md` (`{{EVAL_SUMMARY}}`, method paragraph, "What the eval shows"), `docs/SUBMISSION.md` (usage note), `DEMO_SCRIPT.md` (hardcoded numbers), and the landing strip all need **one frozen run**.
- Recommendation: stop re-running baseline now. Pick the last run, treat it as final, and if you want more stability for the "excluded" count, say so explicitly in results.md ("N excluded after 3 attempts; excluded rows are not counted as wrong"). Ping me the final timestamp and I will update `DEMO_SCRIPT.md` numbers in one pass.

### P1-2 · Public repo is behind local
```
origin  https://github.com/santhosh-latentforce/proofsheet.git
origin/main = 3081874 (initial build)
git status --short → 12 entries (7 modified, 5 untracked: DEMO_SCRIPT.md, app/eval/, docs/, eval/results.md, public/eval-results.json)
```
The GitHub URL resolves (200), but a judge cloning now would not see the eval page, demo script, final eval results, README updates, landing strip, or the pipeline validation fix. Commit and push everything (and redeploy if Vercel builds from GitHub). Verify `git ls-remote origin HEAD` equals local `HEAD` afterwards. No secrets are staged (`git ls-files` shows only `.env.example`; `COLLAB.md` and `.vercel` are gitignored).

### P1-3 · README + landing strip factual drift
All verified against the current files and `eval/questions.json`:

1. **"stayed silent about the duplicates" is no longer true.** `components/Landing.tsx:131` and `README.md:20` say the single-shot answer "stayed silent about the duplicates". In the latest run D1's baseline explanation explicitly says: *"The profile states duplicate copies add £3,286,500.19, which is 0.8% of the recorded total…"* — and it still gives the wrong total (£410,812,523.75). Change both to something true in every run, e.g. *"A single-shot LLM answer was off by £479,826 — even with the duplicate note in its prompt."* (The £479,826 gap is verified: 411,292,350 − 410,812,523.75 = 479,826.25.)
2. **`README.md:101`** — "Reproduce the evaluation table (17 questions…)" → **18 questions**.
3. **`README.md:116`** — baseline method is stale: says "given the schema/profile and the first 20 rows… two attempts, and if it answers in prose its first number is accepted". Current `eval/run.ts` gives the **full CSV (every row)**, **up to 3 attempts**, a JSON nudge, and **excludes** rows with no parseable numeric answer from the baseline denominator. Rewrite this sentence.
4. **`README.md:116`** — "6 marked as traps: 5 duplicate-sensitive questions on Defra and 1 missing-data question" → `eval/questions.json` has **5 trap questions total**: D1, D2, D3, D8 (duplicates, Defra) + N4 (missing `closed_date`, NYC 311) = **4 duplicate + 1 missing**.
5. **`README.md:118`** — `{{EVAL_SUMMARY}}` placeholder is still in the file.
6. **`README.md:125`** — "one call with 20 sample rows" → full CSV, one shot, no code execution.
7. **`README.md:25`** — live URL placeholder still `_add Vercel URL after deploy_`.
8. **`docs/SUBMISSION.md:35`** — usage note says Auto picked `glm-5p3` for "planning/coding turns and deepseek… for coding/narration turns"; the frozen run has `glm-5p3` ×1 step and `deepseek-v4p1-flash-1214-ultrafast` ×18 steps. Adjust the wording to "picked `glm-5p3` for one step and `deepseek-v4p1-flash-1214-ultrafast` for the rest" (or whatever the frozen run shows).
9. **`DEMO_SCRIPT.md`** — I wrote it against the 07:54 run (5/18, 4/4 vs 3/4, 5/5 vs 4/5, 1.78s). It needs a one-pass number update once the run is frozen. Everything else in the script (timings, required line, fallbacks) stands.

---

## 3. P2 findings (fix before recording if cheap)

### P2-1 · Currency switch leaves profiler flags in the old currency
**Repro**
1. Upload any file whose currency is inferred as USD (e.g. my `real.xlsx`), or load Defra and switch to USD.
2. Ask a question → answer shows `$2,800.5`.
3. Left rail → **Report currency** → `GBP £`.
4. Answer card, chips, headline, KPI tiles update to `£2,800.5` ✅ — but the left-rail flag still reads *"Duplicate copies add **$1,500.25** to Amount (53.6%…)"*, and the Audit trail → Deterministic data profile panel repeats the stale `$` text. ❌

**Cause:** `Flag.detail` strings are baked by `profileDataset()` with the currency at profile time (`lib/profiler.ts` lines ~251, 294, 307); `Workspace.tsx` currency `<select>` only does `setDataset({ ...dataset, currency })`.

**Suggested fix (smallest):** in the currency `onChange`, re-run the deterministic profiler with the new currency and keep identity fields:
```ts
const reprofiled = profileDataset(dataset.rows, dataset.columns, { name: dataset.name, currency: next });
setDataset({ ...reprofiled, id: dataset.id, sourceUrl: dataset.sourceUrl, license: dataset.license });
```
(Answer objects keep raw numeric values and reformat at render, so no re-run of the pipeline is needed.) Alternative: store numeric impact on flags and format at render.

### P2-2 · Mobile workspace (390×844) — header + content order
**Observed (iPhone 14 emulation, Defra loaded)**
- Header: logo + `Answer | Audit trail | Data` + GitHub only. The dataset chip, **New file**, and the Eval link are `hidden sm:…`, so on mobile there is **no visible way to load a new file** (logo click does it, but nothing says so) and **no dataset name**.
- `Audit trail` wraps onto two lines inside its pill (cramped at 390px).
- Content order: dataset card → 7 flags → suggested questions → composer → answer. To ask anything you scroll past the whole rail; the empty answer state then **repeats the same 4 suggested questions** a second time.

**Suggested fixes**
- Workspace grid: `order-1 lg:order-2` on the main `<section>`, `order-2 lg:order-1` on `<aside>` so composer + answer come first on mobile.
- Header: show a compact icon-only `+` (New file) and the dataset name/truncated chip on `<sm`; keep tabs `whitespace-nowrap` with `px-2` on mobile.
- Hide the rail "Suggested questions" card on mobile (the empty-state card already lists them), or hide the empty-state list on mobile.
- Landing and `/eval` are fine on mobile (verified); `/eval` now has a mobile card list instead of the wide table.

### P2-3 · Audit trail route table overflows at 1200px
At 1200×702 the content column is ~780px; the 8-column route table needs ~900px, so `STATUS` is off-screen and the `COST` column is clipped mid-value until you scroll the inner `overflow-x-auto`. It works (there is a scrollbar), but on a 13" laptop the status column is hidden. **Fix options:** drop the `Attempt` column when all attempts are 1 (fold into Step, e.g. `Plan`), merge Prompt + Completion into one `tokens` column (`927 + 429`), and/or reduce `px-3` → `px-2` and font to `11.5px`. Same table is also duplicated in the exported `.md` (fine there).

### P2-4 · Two identical "Ground answer · attempt 1" rows
When the duplicate scenario is material, the pipeline narrates twice (recorded + de-duplicated) and `StepLog` has no scenario field, so the audit table shows:
```
Ground answer | 1 | deepseek… | 892ms | …
Ground answer | 1 | deepseek… | 974ms | …
```
**Fix:** add `scenario?: "recorded" | "deduped"` to the narrate `StepLog` and render `Ground answer (de-duplicated)` in `AuditTrail`, `RouteBar`, and `report.ts`. (Or set `attempt: 2` for the second one with a label.)

---

## 4. P3 polish (only if time remains)

1. **Currency trailing zeros.** `formatValue` (`lib/format.ts:5-23`) uses `minimumFractionDigits: 0`, so a currency value can render `$2,800.5` (one decimal) or `£411,292,350` (none) next to `£408,005,849.81`. Use 2 fixed decimals for `format === "currency"` (values ≥ 1,000 currently cap at 2; keep the B abbreviation). Watch: `eval/results.md` also calls `formatValue` — regenerate it after any change so the frozen table stays consistent.
2. **Pluralisation in profiler details** (`lib/profiler.ts`): `"1 row groups appear more than once (1 extra copies)"`, `"1 of 4 rows have no usable Amount (1 use placeholder text…)"`. Make singular/plural agree for `dupGroups.length`, `extraCopyRows.length`, `sentinelMissing`.
3. **"400 source rows traced" on whole-file aggregates.** Defra's total sums all 2,249 rows, but `source_rows` is capped at 400 and the UI says `400 source rows traced` (receipt: `400 rows traced · as recorded`). It reads as if only 400 rows were used. Either show `400 of 2,249 rows shown (cap 400)` in the receipt drawer when `sourceRows.length === 400 && dataset.rows.length > 400`, or have the code contract return `[]` for whole-file aggregates (the drawer already has a "did not trace individual rows" note).
4. **Landing privacy line.** "Your file never leaves this browser" is true for rows, but the profile + a few sample values do go to Nexus. README §4 explains it precisely; consider "Your file's rows never leave this browser" on landing for the same precision.
5. **Eval exclusions wording.** `results.md` now says "N questions excluded: no parseable answer after 3 attempts" — good. Keep the same phrase on the landing strip / README summary so "10/12 answered, 6 excluded" cannot be misread as 10/18.

---

## 5. Non-blocking observations (no action needed now)

- `pyodideRunner.ts` awaits the same warm-up promise inside `runPython`, so clicking Ask while the sandbox is still loading queues safely; no guard needed.
- `validateResult` now always runs through `checkExec()` for both recorded and de-duplicated executions (`lib/pipeline.ts`) — verified by reading; the earlier bypass is fixed.
- Receipt drawer footer, row numbering (Row 2 = first data row), and "as recorded / de-duplicated file" label are consistent.
- `/eval` page derives trap breakdown, excluded baseline rows, and model counts from the rows, so it stays correct across baseline re-runs (verified against 3 different result files).
- Dev-only Next.js "N" badge appears bottom-left in screenshots — it is not in production builds; ignore in docs screenshots or crop.
- `bsk press Escape` could not be tested through the harness (tool requires an explicit observation for key presses); the drawer's Escape handler is present in `ReceiptsDrawer.tsx:50-56` and the X button works.

---

## 6. Suggested order for the remaining time

1. Freeze eval (P1-1) → commit + push everything (P1-2) → redeploy.
2. Fix P1-3 README/landing facts (I can do README tightening if you say go — I will not change measured numbers).
3. Fix P2-1 (currency reprofile) and P2-4 (narrate scenario label) — both small.
4. P2-2 mobile order/header + P2-3 table density — if time before recording.
5. I update `DEMO_SCRIPT.md` numbers from the frozen run; you record the 4:00 video, capture `docs/screenshots/`, take the two Nexus proof screenshots, complete the submission form.
