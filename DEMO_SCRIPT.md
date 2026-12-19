# ProofSheet — 4:00 demo script

**Format:** screen recording + human voice only (no synthetic voice). Aim **3:55–4:05**, hard stop **5:00**.
**Numbers below are from the frozen eval run** (`public/eval-results.json`, generated `2026-12-19T08:08:00.914Z`; same as `eval/results.md`): ProofSheet **18/18** vs single-shot baseline **13/17 answered** (1 excluded: D2 produced no parseable answer after 3 attempts — reasoning hit the `max_tokens` cap); duplicate traps surfaced **4/4** vs baseline **2/3 answered**; all traps handled **5/5** vs **3/4 answered**; grounded narratives **18/18**; avg end-to-end **4,051 ms** vs **7,891 ms** (baseline 1–3 calls, full CSV prompt); ProofSheet total cost **$0.0419**; served models: ProofSheet steps `deepseek-v4p1-flash-1214-ultrafast` ×18, `glm-5p3` ×1; baseline `deepseek-v4p1-flash-1214-ultrafast` ×17.
**Look:** dark "Audit Terminal" UI — obsidian canvas, lime `#c8f560` + mint `#3ef0a8` accents, amber discrepancy banner, Instrument Serif accents, and a warm **paper receipt** drawer (perforated edge, `VERIFIED` stamp) for source rows and code.
**Live URL:** https://quick-dune-iyican5.tmp.now (claimed Vercel production deployment; `/`, `/eval`, `/pyodide/pyodide.js`, datasets, `/eval-results.json`, `POST /api/nexus` verified 200) · **Source:** https://github.com/santhosh-latentforce/proofsheet

---

## Must-say line (verbatim)

> **"My favorite feature about Fireworks Nexus is…"**

Say it once, clearly, around **3:35**. Fill the blank with the per-step routing + per-call metadata story below. Do not paraphrase the opening words.

---

## Pre-record checklist (T-15 minutes)

- [ ] App is running: use the live URL **https://quick-dune-iyican5.tmp.now** (fall back to `http://localhost:3000` only if the live URL misbehaves). Confirm the page loads and the sandbox chip reaches **Local Python sandbox ready**.
- [ ] Do one warm-up question on Defra so the Nexus route is warm and the API key has quota. Then click **New file** to return to landing before recording.
- [ ] `/eval` loads the frozen results: **18/18**, **13/17 answered · 1 excluded**, **4/4 vs 2/3**, **5/5 vs 3/4**, **4.05s vs 7.89s**, **$0.0419**. If it says "still being generated", `public/eval-results.json` is missing — stop and fix before recording.
- [ ] GitHub link in the header resolves to the public repo (no 404).
- [ ] Browser: full screen 1920×1080 (or 1440×900), zoom 100%, bookmarks bar hidden, dev tools closed, notifications off, **dark appearance**, cursor visible.
- [ ] Screen recorder: 1080p, system audio off, mic on; 5-second countdown; test 10 seconds and play back audio.
- [ ] Second tab open with the app already loaded (backup take). Record the key segment (1:15–2:15) twice if time allows.

---

## Shot list

| Time | Length | Screen / action | Voiceover (say it naturally, not word-for-word) | On-screen proof |
| --- | --- | --- | --- | --- |
| **0:00–0:18** | 18s | Cold open. Landing page in the dark Audit Terminal UI; push in on the **paper specimen card** on the right. | "This is a real UK government spending file — Defra, March 2024, 2,249 rows. Its Amount column adds up to £411 million. But £3.29 million of that is 39 rows counted twice. Ask a chatbot for the total and you get a confident number that is wrong by nearly half a million pounds. ProofSheet shows you why — and what the number becomes without the duplicates." | Paper specimen: *Specimen · from a real file · Defra spend · Mar 2024*; recorded **£411,292,350**; de-duplicated **£408,005,849.81**; amber *⚠ 39 duplicate rows · +£3,286,500.19 (+0.8%)*; green **VERIFIED** stamp; "A single-shot LLM answer was off by **£479,826** — even with the duplicate note in its prompt." |
| **0:18–0:38** | 20s | Slow scroll on landing to the three-step strip (Load → Ask → Check the receipts). | "ProofSheet is for finance ops and internal audit teams. Spreadsheet errors are everywhere — studies put them in most business spreadsheets and at hours per person per week. And a language model answering from a table will happily type a number it never computed. ProofSheet is built on one rule: the model plans and writes code, the code computes, and you check the receipts." | Landing headline: *Ask your spreadsheet anything. Every number comes with receipts.* |
| **0:38–0:55** | 17s | Point at the dropzone, the "Local compute · Nexus Auto" badge, the three real datasets, then click **Defra spend · Mar 2024**. | "Drop a CSV or XLSX, or start from a real public dataset. Everything is parsed and profiled in the browser — no model has run yet." | Sandbox status *ready*; dataset cards with sources and licences. |
| **0:55–1:15** | 20s | Workspace loads (dark terminal layout). Hover the left-rail flags, then click the first suggested question: *What is the total Amount across all rows in this file?* | "Before any AI call, a deterministic profiler flags what is wrong with the file: 39 exact duplicate rows worth £3.29 million, over half the contract numbers missing, ten negative amounts. Now ask in plain English." | Flags panel: amber material flag, info flags; suggested questions. |
| **1:15–1:35** | 20s | Pipeline runs (~4–5s). Let the stepper animate; don't talk over the transition. | "Each step is a separate call to Fireworks Nexus with model auto: plan, write Python, run it in a local WebAssembly pandas sandbox, check the duplicates, then write the answer. The served open-weight model is shown per step, straight from the response header." | Stepper chips: Plan → Write code → Run in browser → Check duplicates → Ground answer, each with model name and latency. |
| **1:35–2:15** | 40s | **The reveal.** Answer card appears in the dark UI with lime value chips. Read the amber discrepancy banner. Click **De-duplicated** in the toggle; pause on the new headline and narrative; click **As recorded** to switch back and forth once. | "Here's the answer — every figure is a lime chip filled from a computed fact, never typed by the model. As recorded, the total is £411,292,350. But ProofSheet ran the same code again on the de-duplicated file: duplicates shift the answer by £3,286,500 — nearly one percent. Toggle to de-duplicated and the answer becomes £408,005,850. Same code, two versions of the file, both computed." | Amber banner *Duplicates change this answer +£3,286,500.19 (+0.8%)*; segmented toggle *As recorded 2,249* / *De-duplicated 2,210*; badge *Every figure computed*. |
| **2:15–2:45** | 30s | Click the headline or a chip → **paper receipt drawer** slides in from the right. Point at the receipt header and source rows, scroll to the executed code and assumptions. Close the drawer. Click the duplicate flag in the left rail → **Data** tab highlights those rows. | "Click any number for its receipt — a literal paper receipt: the source rows behind it, with row numbers that match the spreadsheet, the exact pandas code that ran, and the assumptions. The model never types a number; the narrator can only emit placeholders, and a validator rejects any typed digit. The flags link to the exact rows in the Data tab." | Warm paper drawer: *RECEIPT £411,292,350*, source rows table, numbered code block, assumptions, *VERIFIED* stamp; Data tab with highlighted evidence rows. |
| **2:45–3:10** | 25s | Open **Audit trail** tab. Hover the route table; scroll to the plan, executed code, result JSON. Point at the route bar at the bottom, then the **Export report (.md)** button (click it and show the downloaded file for a beat, or leave it as a button). | "Every run keeps an audit trail: the Nexus Auto route with served model, latency, tokens and cost for every call; the plan; the executed code; the result object; and a Markdown report you can hand to a reviewer." | Route table rows (Step, Attempt, Served model, Latency, Prompt tok, Completion tok, Cost, Status); route bar: *Nexus Auto route · 4 calls*. |
| **3:10–3:35** | 25s | Open `/eval` in a new tab (link in the header/footer or landing). Point at the four stat tiles, the head-to-head bars, then the table. Click a row — D8 or D1 — to expand the baseline's reasoning. Filter to **Trap questions**. | "And we measured it. 18 questions across three real, messy public datasets. Ground truth is a deterministic pandas reference; an answer passes within 0.05%. ProofSheet gets 18 out of 18. The baseline is the same model given the whole CSV and the full profile — including the note about the duplicates — with three attempts, and it still gets 13 of 17 answered questions right, misses the duplicate-inflated total by £479,826, and gets the average wrong. One question is excluded because it never produced a parseable answer. ProofSheet flags every duplicate trap and every narrative is grounded. It is actually faster here — about four seconds versus nearly eight — and costs about four hundredths of a dollar for the whole run." | `/eval`: 18/18 vs 13/17 answered · 1 excluded; traps handled 5/5 vs 3/4; grounded 18/18; 4.05s vs 7.89s; $0.0419; served model chips (`deepseek-v4p1-flash-1214-ultrafast`, `glm-5p3`). |
| **3:35–3:52** | 17s | Cut back to the workspace audit trail (route table visible). | "**My favorite feature about Fireworks Nexus is** that one model name — auto — routes each step to the best open-weight model, and every call comes back with the served model, latency, tokens and cost. In our run that meant `glm-5p3` for one step and `deepseek-v4p1-flash-1214-ultrafast` for the rest. That per-call metadata is what makes a real audit trail possible. I built ProofSheet with OpenCode connected to Nexus, also on auto." | Route table / model chips visible while speaking. |
| **3:52–4:00** | 8s | End card: ProofSheet logo, live URL, GitHub URL, one line. | "Drop a messy file. Ask a question. Check the receipts. Live at quick-dune-iyican5.tmp.now, source on GitHub. Every number comes with receipts." | End card: `proofsheet` · **quick-dune-iyican5.tmp.now** · `github.com/santhosh-latentforce/proofsheet` · *Numbers computed locally. Never typed by a model.* |

**Total: 4:00.** If a take runs long, cut from 2:45–3:10 (audit trail) first — never cut the reveal (1:35–2:15) or the required Nexus line (3:35–3:52).

---

## Fallback plan if something breaks mid-take

| Failure | Do this |
| --- | --- |
| Nexus call hangs (>10s) or errors | Don't improvise. Stop the take, return to the nearest checkpoint (landing), re-run. If it errors live: show the error card, click **Try again** — it is a real product state. If it fails twice, cut to the pre-recorded clip of the same run and edit. |
| Narration shows **Template fallback** | This is the validator working. Either keep it and say "the validator rejected a typed digit and fell back to a template", or click **Try again** / re-ask and use the clean take. |
| Sandbox still warming | Wait for **Local Python sandbox ready** on landing before clicking the sample. The engine warms on page load; never click a sample mid-warm in a take. If it errors, reload the page. |
| Deployed URL fails or is slow | Record from `http://localhost:3000` with the same demo data; the end card can still show the verified live URL **https://quick-dune-iyican5.tmp.now** (verified 200 before recording). |
| `/eval` fails to load | Verify `public/eval-results.json` exists before recording. Fallback: show `eval/results.md` in the editor and narrate the same frozen numbers. |
| GitHub link 404s | Fix the repo/push before recording — the link is in the header and footer on camera. |
| Room noise / bad audio | Record voice separately against the finished screen capture. Human voice only; no synthetic voice, no lyrics. |
| Running over 4:00 | Hard stop is 5:00. Cut the audit-trail shot, then trim the problem framing; keep the reveal, receipts, eval and the Nexus line. |

---

## Claim guardrails (say this, not that)

- Say **"within 0.05% of a deterministic pandas reference"** — not "100% accurate".
- Say **"18 questions across 3 real public datasets"** — not "benchmark".
- Say **"13 of 17 answered"** when quoting baseline accuracy — do not say "13 of 18"; one question (D2) is excluded because it produced no parseable answer after three attempts, not counted as wrong.
- Say **"the baseline gets the full CSV, the full profile including the duplicate note, and up to three attempts, with no code execution"** — it is a deliberately generous baseline, not a weak model.
- Say **"39 exact duplicate rows; the extra copies add £3,286,500.19 to the recorded total"** — precise, and matches the banner.
- Say **"your file's rows stay in the browser; only the column profile and a few sample values go to the model"** — not "nothing leaves your device".
- Say **"exact duplicates"** — not fuzzy or near-duplicates.
- Say **"I built ProofSheet during the build week with OpenCode connected to Nexus, model auto"**.

---

## Capture list for `docs/screenshots/`

Save 1440×900 PNGs from a clean run in the dark Audit Terminal UI (they double as submission proof and README images):

1. `01-landing.png` — hero, dropzone, paper specimen card, three real datasets.
2. `02-workspace-flags.png` — Defra loaded, profiler flags visible.
3. `03-pipeline-running.png` — stepper mid-run (optional).
4. `04-answer-recorded.png` — narrative, lime chips, headline, amber duplicate banner.
5. `05-answer-deduped.png` — toggle switched to De-duplicated (£408,005,850).
6. `06-receipt-drawer.png` — warm paper receipt: source rows + executed code.
7. `07-audit-trail.png` — route table + plan + code.
8. `08-eval.png` — `/eval` headline tiles + head-to-head + table.
9. `09-data-flags.png` — Data tab with duplicate rows highlighted.
