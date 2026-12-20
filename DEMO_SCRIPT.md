# ProofSheet — 4:00 demo script

**Format:** screen recording + human voice only (no synthetic voice). Aim **3:55–4:05**, hard stop **5:00**.
**Live URL:** https://express-perseus-ma5xn6e.tmp.now (verified: `/`, `/eval`, `/pyodide/pyodide.js`, datasets, `/eval-results.json`, `POST /api/nexus` all 200) · **Source:** https://github.com/santhosh-latentforce/proofsheet
**Look:** dark "Audit Terminal" UI — obsidian canvas, lime `#c8f560` + mint `#3ef0a8` accents, amber discrepancy banner, Instrument Serif accents, and a warm **paper receipt** drawer (perforated edge, `VERIFIED` stamp) for source rows and code.
**Numbers below are frozen/verified:**
- **Audit mode, sample answer** (bundled in `lib/samples.ts`): **3 of 8 claims don't hold up** — 5 verified, 2 wrong, 1 unsupported. Total claimed £410,812,523.75 vs file £411,292,350.00 → −£479,826.25 (−0.12%); de-duplicated £408,005,849.81. Average claimed £182,665.00 vs £182,877.88. Unsupported: "spending grew 4.2% year on year".
- **Audit mode, live one-shot answer** (Nexus Auto, profile + 20 sample rows, one call): **1 of 6 claims don't hold up** — 5 verified, 1 wrong, 0 unsupported; **3.23 s end-to-end, 2 Nexus calls** (extract claims → check), served `deepseek-v4p1-flash-1214-ultrafast`. Wrong claim = the headline total: claimed £410,812,524 vs file £411,292,350 → −£479,826 (−0.12%); de-duplicated £408,005,849.81. Verified: 2,249 rows, 39 duplicate rows adding £3,286,500.19, 10 negative amounts, −£13,883,343.94.
- **Ask mode eval** (`public/eval-results.json`, generated `2026-12-19T08:08:00.914Z`): ProofSheet **18/18** vs single-shot baseline **13/17 answered** (1 excluded: D2 produced no parseable answer after 3 attempts — reasoning hit the `max_tokens` cap); duplicate traps surfaced **4/4** vs baseline **2/3 answered**; all traps handled **5/5** vs **3/4 answered**; grounded narratives **18/18**; avg end-to-end **4,051 ms** vs **7,891 ms** (baseline 1–3 calls, full CSV prompt); ProofSheet total cost **$0.0419**; served models: ProofSheet steps `deepseek-v4p1-flash-1214-ultrafast` ×18, `glm-5p3` ×1; baseline `deepseek-v4p1-flash-1214-ultrafast` ×17.

---

## Must-say line (verbatim)

> **"My favorite feature about Fireworks Nexus is…"**

Say it once, clearly, at **3:35**. Fill the blank with the per-step routing + per-call metadata story below. Do not paraphrase the opening words.

---

## Pre-record checklist (T-15 minutes)

- [ ] App is running: use the live URL **https://express-perseus-ma5xn6e.tmp.now** (fall back to `http://localhost:3000` only if the live URL misbehaves). Confirm the page loads and the sandbox chip reaches **Local Python sandbox ready**.
- [ ] Warm-up: load **Defra spend · Mar 2024**, run **Audit an AI answer → Try a sample AI answer** once to confirm the route, quota and Pyodide are warm, then click **New file** to return to landing before recording.
- [ ] `/eval` loads the frozen results: **18/18**, **13/17 answered · 1 excluded**, **4/4 vs 2/3**, **5/5 vs 3/4**, **4.05s vs 7.89s**, **$0.0419**. If it says "still being generated", `public/eval-results.json` is missing — stop and fix before recording.
- [ ] GitHub link in the header resolves to the public repo (no 404).
- [ ] Browser: full screen 1920×1080 (or 1440×900), zoom 100%, bookmarks bar hidden, dev tools closed, notifications off, **dark appearance**, cursor visible.
- [ ] Screen recorder: 1080p, system audio off, mic on; 5-second countdown; test 10 seconds and play back audio.
- [ ] Second tab open with the app already loaded (backup take). Record the audit reveal (0:54–1:54) twice if time allows.
- [ ] Decide which audit run you will show: **live one-shot** (best story: a real model answers, then gets audited — 1 of 6 claims wrong) with **sample answer** as the fallback (3 of 8 wrong, deterministic).

---

## Shot list

| Time | Length | Screen / action | Voiceover (say it naturally, not word-for-word) | On-screen proof |
| --- | --- | --- | --- | --- |
| **0:00–0:20** | 20s | Cold open on the landing page (dark Audit Terminal UI): headline, dropzone, three sample buttons, then push in on the **paper 'Real example · AI answer audited' strip** at the bottom. | "This is a real UK government spending file — Defra, March 2024, 2,249 rows. A frontier model was given the file — and told about its duplicate rows — and said the total was £410.8 million. The file actually adds up to £411,292,350. And £3.29 million of that is 39 rows counted twice. The AI's answer was wrong by £479,826. ProofSheet stamps that claim WRONG — and shows the receipt." | Headline: *Every number comes with receipts.* Paper strip: *Real example · AI answer audited · Defra spend · Mar 2024*; AI answer said **£410,812,523.75** (struck through); The file computes **£411,292,350.00**; Off by **£479,826**; *See the eval →*. |
| **0:20–0:38** | 18s | Hold on the landing (headline, dropzone, the three sample buttons), then point at the paper example strip and *See the eval →*. | "ProofSheet is for finance ops and internal audit teams. Spreadsheet errors are everywhere — studies put them in most business spreadsheets and at hours per person per week. And an AI answer about your data has to be re-checked, because the model will happily type a number it never computed. ProofSheet does two things: it audits any AI answer about a spreadsheet — extracting every number, recomputing it locally in your browser, and stamping each claim verified, wrong or unsupported — and it can answer the question itself, with receipts." | Landing: *Drop a CSV or XLSX here*, *Try the Defra spend sample*, HM Treasury / NYC 311 sample buttons, sandbox status line. |
| **0:38–0:54** | 16s | Point at the dropzone, then click **Try the Defra spend sample**. | "Drop a CSV or XLSX, or start from a real public dataset. Everything is parsed and profiled in the browser — no model has run yet." | Sandbox status *ready*; flags rail appears (39 exact duplicate rows, 1,203 missing contract numbers, 10 negative amounts). |
| **0:54–1:14** | 20s | In the composer, click **Audit an AI answer** (mode toggle: `Ask the file` / `Audit an AI answer`), then click **Get a live AI answer to audit** *(fallback: Try a sample AI answer)*. Let the audit run — don't talk over the verdict landing. | "Let's audit a live model. One click asks a one-shot open model on Nexus Auto about the file — the usual 'paste your CSV into a chatbot' workflow. Then ProofSheet extracts every numeric claim from its answer, writes pandas checks, and recomputes them right here in the browser sandbox. The file never leaves this machine." | Mode toggle with *Audit an AI answer* active; buttons *Audit answer*, *Get a live AI answer to audit*, *Try a sample AI answer*; progress → audit verdict. |
| **1:14–1:54** | 40s | **The audit reveal.** Point at the verdict header and counts, then the **WRONG** claim card (claimed → file says → delta → de-duplicated), then scroll through the VERIFIED cards. | "Here's the verdict: one of six claims doesn't hold up — five verified, one wrong, zero unsupported. The model got the row count right, the duplicate count right, the negative amounts right — but the headline number is wrong. It claimed £410,812,524; the file computes £411,292,350 — off by £479,826, about a tenth of a percent — and on the de-duplicated file the same check gives £408,005,849.81. On the bundled sample answer it's even starker: three of eight claims don't hold up — two wrong, one unsupported, because 'spending grew 4.2% year on year' can't be derived from the file at all." | Verdict: *1 of 6 claims don't hold up.* Counts **5 Verified / 1 Wrong / 0 Unsupported**; WRONG card: *"total Amount across all 2,249 rows is approximately £410,812,524"* → claimed £410,812,524 (struck through), file says £411,292,350, **−£479,826 (−0.12%)**, *de-duplicated: £408,005,849.81*; VERIFIED cards for 2,249 rows, 39 duplicate rows, +£3,286,500.19, 10 negative amounts, −£13,883,343.94. |
| **1:54–2:20** | 26s | Click **Receipt** on the wrong claim → **paper receipt drawer** slides in. Point at the computed value, basis, source rows and the code block; close the drawer. | "Click any claim for its receipt — a literal paper receipt: the computed value, the source rows behind it — row numbers match the spreadsheet — and the exact pandas code that ran. Nothing in this receipt was typed by a language model." | Warm paper drawer: *PROOFSHEET · RECEIPT* **£411,292,350.00**; *totals £410,812,524 — computed from the file*; *BASIS: AS RECORDED · 2,249 ROWS*; source rows (Row 2 = first data row); code that computed it. |
| **2:20–2:48** | 28s | Switch the composer back to **Ask the file**, click the suggested question *What is the total Amount across all rows in this file?* Wait for the grounded answer. Read the amber banner, then click **De-duplicated** in the toggle. | "And when you want the right answer instead of a verdict, switch to Ask the file. Every figure is a lime chip filled from a computed fact, never typed by the model. The same file, the same code: as recorded, £411,292,350. Toggle to de-duplicated and it becomes £408,005,850. Duplicates shift the total by £3,286,500 — nearly one percent — and ProofSheet quantifies it instead of hiding it." | Amber *LEDGER DISCREPANCY · 39 EXACT DUPLICATE ROWS · +£3,286,500.19 +0.8%* banner with *As recorded 2,249* / *De-duplicated 2,210* toggle; grounded chips; hero **£411,292,350.00** → **£408,005,849.81**; KPI tiles (2,210 rows, £184,618.03 average). |
| **2:48–3:12** | 24s | Open **Audit trail** tab (or stay on the audit run's trail): hover the route table, scroll to the verification code / plan / profile. Point at the route bar. | "Every run keeps an audit trail: the Nexus Auto route with the served open-weight model, latency, tokens and cost for every call, plus the verification code, the analysis plan and the data-quality flags. That's what makes a verdict reproducible." | Route table rows (Step, Served model, Latency, Tokens IN + OUT, Cost, Status — *Ground answer DE-DUPLICATED* where relevant); route bar *Nexus Auto route · N calls · 1 open model*. |
| **3:12–3:35** | 23s | Open `/eval` in a new tab. Point at the four stat tiles, the head-to-head bars, then the table; click a row (D8 or D1) to expand the baseline's reasoning. | "And we measured the Ask mode on 18 questions across three real, messy public datasets. ProofSheet matches the reference on all 18. The baseline is the same model given the whole CSV, the full profile including the note about the duplicates, and three attempts — and it still gets 13 of 17 answered questions right, misses the duplicate-inflated total by £479,826, and gets the average wrong. One question is excluded because it never produced a parseable answer. ProofSheet flags every duplicate trap and every narrative is grounded. It's actually faster here — about four seconds versus nearly eight — and costs about four hundredths of a dollar for the whole run." | `/eval`: **18/18** vs **13/17 answered · 1 excluded**; traps **5/5** vs **3/4**; dup traps **4/4** vs **2/3**; grounded **18/18**; **4.05s vs 7.89s**; **$0.0419**; served model chips (`deepseek-v4p1-flash-1214-ultrafast`, `glm-5p3`). |
| **3:35–3:52** | 17s | Cut back to the workspace audit trail (route table / verification code visible). | "**My favorite feature about Fireworks Nexus is** that one model name — auto — routes each step to the best open-weight model, and every call comes back with the served model, latency, tokens and cost. In our run that meant `glm-5p3` for one step and `deepseek-v4p1-flash-1214-ultrafast` for the rest. That per-call metadata is what makes both the audit trail and the verdicts reproducible. I built ProofSheet with OpenCode connected to Nexus, also on auto." | Route table / model chips visible while speaking. |
| **3:52–4:00** | 8s | End card: ProofSheet logo, tagline, live URL, GitHub URL. | "Drop a messy file. Paste an AI answer — or ask the file yourself. Check the receipts. Live at express-perseus-ma5xn6e.tmp.now, source on GitHub. Your AI said this about your data — every number comes with receipts." | End card: `proofsheet` · **express-perseus-ma5xn6e.tmp.now** · `github.com/santhosh-latentforce/proofsheet` · *Your AI said this about your data. Every number comes with receipts.* |

**Total: 4:00.** If a take runs long, cut from 2:48–3:12 (audit trail) first — never cut the audit reveal (1:14–1:54), the Ask-mode toggle (2:20–2:48), or the required Nexus line (3:35–3:52).

---

## Fallback plan if something breaks mid-take

| Failure | Do this |
| --- | --- |
| Live one-shot answer fails or is slow (>15s) | Use **Try a sample AI answer** instead — it is a first-class button and deterministic (3 of 8 claims don't hold up: 2 wrong, 1 unsupported). If the live call errors on camera, show the error card and **Try again**; if it fails twice, cut to the sample take. |
| Live answer happens to be all correct | Valid outcome ("All N claims check out") — either keep it and say so, or re-run / use the sample answer so the WRONG card and its receipt are on screen. |
| Audit fails ("Could not audit that answer") | Show the error card, click **Try again** — it is a real product state (contract + repair loop, max 2 retries). If it fails twice, cut to the sample-answer take. |
| Narration shows **Template fallback** | This is the validator working. Either keep it and say "the validator rejected a typed digit and fell back to a template", or click **Try again** / re-ask and use the clean take. |
| Sandbox still warming | Wait for **Local Python sandbox ready** on landing before clicking the sample. The engine warms on page load; never click a sample mid-warm in a take. If it errors, reload the page. |
| Deployed URL fails or is slow | Record from `http://localhost:3000` with the same demo data; the end card can still show the verified live URL **https://express-perseus-ma5xn6e.tmp.now** (verified 200 before recording). |
| `/eval` fails to load | Verify `public/eval-results.json` exists before recording. Fallback: show `eval/results.md` in the editor and narrate the same frozen numbers. |
| GitHub link 404s | Fix the repo/push before recording — the link is in the header and footer on camera. |
| Room noise / bad audio | Record voice separately against the finished screen capture. Human voice only; no synthetic voice, no lyrics. |
| Running over 4:00 | Hard stop is 5:00. Cut the audit-trail shot, then trim the problem framing; keep the audit reveal, the Ask-mode duplicate toggle, the eval and the Nexus line. |

---

## Claim guardrails (say this, not that)

- Say **"audits any AI answer"** — the sample answer is bundled and the live answer is a real one-shot Nexus Auto call; both are verified runs (sample 5/2/1; live 5/1/0 in 3.23 s, 2 calls).
- Say **"recomputed locally in the browser with pandas"** for claim checks and Ask-mode figures — the model writes the code, the browser computes.
- Say **"within 0.05% of a deterministic pandas reference"** for the Ask-mode eval — not "100% accurate".
- Say **"18 questions across 3 real public datasets"** — not "benchmark".
- Say **"13 of 17 answered"** when quoting baseline accuracy — do not say "13 of 18"; one question (D2) is excluded because it produced no parseable answer after three attempts, not counted as wrong.
- Say **"the baseline gets the full CSV, the full profile including the duplicate note, and up to three attempts, with no code execution"** — it is a deliberately generous baseline, not a weak model.
- Say **"39 exact duplicate rows; the extra copies add £3,286,500.19 to the recorded total"** — precise, and matches the banner and the specimen.
- Say **"your file's rows stay in the browser; only the column profile and a few sample values go to the model"** — not "nothing leaves your device".
- Say **"exact duplicates"** — not fuzzy or near-duplicates.
- Say **"I built ProofSheet during the build week with OpenCode connected to Nexus, model auto"**.

---

## Capture list for `docs/screenshots/`

All 1440×900 PNGs from the running app in the dark Audit Terminal UI (`docs/screenshots/`):

1. `13-landing-audited.png` — landing hero + audited paper specimen (AI said £410,812,523.75 → file £411,292,350.00 → de-duplicated £408,005,849.81 → ✗ WRONG by £479,826).
2. `10-audit-mode-sample.png` — Audit mode, sample answer: *3 of 8 claims don't hold up* (5 verified, 2 wrong, 1 unsupported), WRONG total card + verified cards.
3. `11-audit-mode-live.png` — Audit mode, live one-shot answer: *1 of 6 claims don't hold up* (5 verified, 1 wrong), WRONG total card.
4. `12-audit-receipt.png` — paper receipt for the wrong claim: £411,292,350.00, basis, source rows, code.
5. `01-landing.png` — earlier Ask-mode landing (kept for history).
6. `02-workspace-flags.png` — Defra workspace: deterministic flags + composer.
7. `03-pipeline-running.png` — Ask-mode stepper mid-run (Plan → Code → Run → Duplicates → Ground).
8. `04-answer-recorded.png` — Ask mode, as recorded: discrepancy banner (+£3,286,500.19 / +0.8%), grounded chips, £411,292,350.00.
9. `05-answer-deduped.png` — Ask mode, de-duplicated: £408,005,849.81, 2,210 rows, £184,618.03 average.
10. `06-receipt-drawer.png` — Ask receipt: paper drawer with source rows + executed code.
11. `07-audit-trail.png` — audit trail: route table (merged tokens, cost, status, *Ground answer DE-DUPLICATED*), plan, profile.
12. `08-eval.png` — `/eval`: 18/18 vs 13/17 answered (1 excluded), traps 5/5 vs 3/4, 4.05s vs 7.89s, $0.0419.
13. `09-data-flags.png` — Data tab with duplicate rows highlighted (`Highlighted only · 64`).
