# Submission packet — ProofSheet

Deadline: **Mon 21 Dec 2026, 04:59 UTC = 10:29 AM IST**. Target: submit **Sunday evening IST** (18 hours early).

## 1. Project details (dashboard → Open project)

**Project name:** `ProofSheet`

**Project description (168 / 180 chars):**
> Audit any AI answer about a spreadsheet, or ask the file yourself. Every number is recomputed locally, each claim stamped verified, wrong or unsupported, with receipts.

**Overview (leads with AI-answer audit):**
> ProofSheet audits AI answers about spreadsheets. Paste an AI answer about a CSV/XLSX — or pull a live one-shot answer from Nexus Auto — and ProofSheet extracts every numeric claim, writes pandas checks, recomputes each claim locally in the browser, and stamps it Verified, Wrong or Unsupported, with the claimed value, what the file actually says, the delta, the de-duplicated value when it matters, and a paper receipt (source rows + executed code). Or ask the file yourself for a grounded answer with a one-click As recorded vs De-duplicated comparison. Built on Fireworks Nexus Auto (open-weight only).

**Public GitHub repository:** https://github.com/santhosh-latentforce/proofsheet

**Live project URL:** https://express-perseus-ma5xn6e.tmp.now — Vercel production deployment with Audit mode (verified 200 for `/`, `/eval`, `/pyodide/pyodide.js`, datasets, `/eval-results.json`, and `POST /api/nexus` → served `deepseek-v4p1-flash-1214-ultrafast`)

**Technologies and prior work (992 / 1000 chars):**
> Built from scratch during build week (19–20 Dec 2026) with OpenCode + Fireworks Nexus (`nexus opencode`, model `auto`, open-weight only). No starter repo or prior code.
> Stack: Next.js 16, React 19, TypeScript, Tailwind v4, Geist, Recharts, lucide-react, PapaParse (CSV), SheetJS (XLSX), Pyodide (Python 3.14 + pandas 3.0 in browser), tsx.
> Server: one Next.js route (`/api/nexus`) proxying Fireworks `chat/completions` with `model: "auto"`; key stays server-side.
> Product: (1) Audit an AI answer — extract numeric claims, generate `check_claims(df)` pandas code, run in Pyodide, stamp Verified/Wrong/Unsupported with receipts; (2) Ask the file — plan → code → local pandas → grounded narrative + duplicate scenario.
> Datasets: Defra spend Mar 2024 (OGL v3.0), HM Treasury spend Jan 2019 (OGL v3.0), NYC 311 sample 1,500 rows (NYC Open Data). Eval ground truth in `eval/questions.json`.
> AI disclosure: code written with OpenCode + Nexus Auto; demo video narrated by the builder in his own voice.

**This project uses paid APIs:** Yes — Fireworks Nexus API (covered by the buildathon Nexus pass/credits).

## 2. Team, track, tools

- Solo builder: Thota Rishik Sai Santhosh
- Track: **Indie** · Model option: **Open-weight models only** · Model: **Nexus Auto (`auto`)**
- Coding agent: **OpenCode** connected via `nexus opencode` (the registration form shows "Claude Code" — update the application/profile if the field is editable; otherwise note OpenCode in the project details above)

## 3. Per-builder: Nexus proof (tab 3 of the form)

- **Nexus Account ID:** `santhoshroyal-420a34` (visible in the Nexus UI next to the profile name — keep it in both screenshots)
- **Usage note:**
  > I used Fireworks Nexus in two ways. (1) Building: OpenCode was routed through Nexus (`nexus opencode`, model `auto`, open-weight only), so every planning, coding and debugging turn in this project went through Nexus Auto — the account's Analytics usage reflects the build sessions. (2) In the product: ProofSheet calls `model: "auto"` at runtime for every question (plan → write pandas → repair on error → ground the narrative). Nexus Auto routes each step separately; in our frozen eval run it served `deepseek-v4p1-flash-1214-ultrafast` for 18 of the 19 ProofSheet steps and `glm-5p3` for one, with the served model read from the `X-Firerouter-Served-Model` response header and shown in the app's route log. Open-weight routing made the multi-step verify-and-narrate loop fast enough (~4s end-to-end) for an interactive tool.
- **Screenshot 1 — Analytics → Usage** (`https://nexus.fireworks.ai/analytics`): date range covering build week (Last 14 days UTC), grouped by model, showing total tokens and model names (`deepseek-v4p1-flash-1214*`, `glm-5p3`, etc.). Keep Account ID visible; hide API keys, email, billing.
- **Screenshot 2 — Savings** (`https://nexus.fireworks.ai/savings`): last 7 days of estimated savings and spend. Keep Account ID visible.

## 4. Social profiles (tab 4)

LinkedIn / X / Discord — add or mark "don't have". (Personal step for Rishik.)

## 5. Demo video (tab 2)

- Human speaker, own voice (no AI voiceover — disqualifies). Aim 4:00, hard stop 5:00.
- Script + shot list: `DEMO_SCRIPT.md`.
- Must include: problem + who it affects · walkthrough of design and how Nexus was used (OpenCode, `auto`, open-weight) · live run with a real input on screen · the sentence **"My favorite feature about Fireworks Nexus is…"** with an example from the build.
- Suggested hero run: Defra Mar 2024 sample → **Audit an AI answer** → **Get a live AI answer to audit** (1 of 6 claims don't hold up: 5 verified, 1 wrong — the total, off by £479,826) → **Receipt** on the wrong claim (source rows + code) → switch to **Ask the file** → *"What is the total Amount across all rows in this file?"* → duplicate banner (+£3,286,500.19 / +0.8%) → toggle De-duplicated (£408,005,849.81) → Audit trail route table → `/eval` page numbers. Fallback: **Try a sample AI answer** (3 of 8 claims don't hold up: 2 wrong, 1 unsupported).

## 6. Review + submit (tab 5)

- [ ] Project details saved (name, description, repo URL, live URL, technologies note, paid APIs = yes)
- [ ] Demo video recorded + selected take
- [ ] Nexus Account ID + usage note + two screenshots
- [ ] Social profiles completed or marked none
- [ ] Click **"I'm ready to submit"**
- [ ] Click **Submit** (before Sunday 21:00 IST; hard deadline Mon 10:29 IST)

## 7. Live URL deployment

**Live URL:** https://express-perseus-ma5xn6e.tmp.now — fresh Vercel production deployment with **Audit mode** (supersedes the earlier temporary deployment). Verified: `/`, `/eval`, `/pyodide/pyodide.js`, bundled datasets, `/eval-results.json` and `POST /api/nexus` all return 200 (API served `deepseek-v4p1-flash-1214-ultrafast` → "pong"). **Claim this deployment** from the Vercel claim link Rishik received in chat before it expires (~55 minutes from creation); if it expires, redeploy with the command below.

If a redeploy is needed after further commits:

```bash
cd /Users/saisanthosh/Documents/nexus-hackathon
npx vercel --prod --yes --env FIREWORKS_API_KEY="$(python3 -c "import json;print(json.load(open('$HOME/.config/opencode/opencode.json'))['provider']['nexus-fireworks']['options']['apiKey'])")"
```

Re-verify after any deploy: landing 200 and contains *"Your AI said this about your data"*, `/pyodide/pyodide.js` 200, `/eval` loads the frozen results, `POST /api/nexus` returns content + `servedModel`. Keep README + dashboard live URL in sync.

## 8. Proof screenshots (docs/screenshots/, 1440×900, dark Audit Terminal UI)

**Audit mode (new dimension):**
- [x] `13-landing-audited.png` — new landing hero + audited paper specimen: AI said £410,812,523.75 → file £411,292,350.00 → de-duplicated £408,005,849.81 → ✗ WRONG by £479,826 · 39 duplicate rows
- [x] `10-audit-mode-sample.png` — Audit mode, sample AI answer: **3 of 8 claims don't hold up** (5 verified, 2 wrong, 1 unsupported); WRONG total claimed £410,812,523.75 vs file £411,292,350.00 (−£479,826.25, −0.12%), de-duplicated £408,005,849.81
- [x] `11-audit-mode-live.png` — Audit mode, live one-shot answer: **1 of 6 claims don't hold up** (5 verified, 1 wrong, 0 unsupported); WRONG total claimed £410,812,524 vs file £411,292,350, de-duplicated £408,005,849.81
- [x] `12-audit-receipt.png` — paper receipt for the wrong claim: £411,292,350.00, basis *as recorded · 2,249 rows*, source rows, executed code

**Ask mode (frozen eval unchanged):**
- [x] `01-landing.png` — earlier Ask-mode landing with real-data paper specimen (kept)
- [x] `02-workspace-flags.png` — Defra workspace: deterministic flags + composer
- [x] `03-pipeline-running.png` — stepper mid-run (Plan → Code → Run → Duplicates → Ground)
- [x] `04-answer-recorded.png` — answer as recorded: discrepancy banner (+£3,286,500.19 / +0.8%), grounded chips, £411,292,350
- [x] `05-answer-deduped.png` — toggled to De-duplicated: £408,005,849.81, 2,210 rows
- [x] `06-receipt-drawer.png` — paper receipt drawer: source rows + executed code
- [x] `07-audit-trail.png` — Nexus Auto route table (merged tokens, cost, status, "Ground answer DE-DUPLICATED"), plan, profile
- [x] `08-eval.png` — `/eval`: 18/18 vs 13/17 answered (1 excluded), traps 5/5 vs 3/4, 4.05s vs 7.89s, $0.0419
- [x] `09-data-flags.png` — Data tab with duplicate rows highlighted (Highlighted only · 64)
- [ ] Nexus Analytics → Usage (Account ID visible, secrets hidden) — manual capture
- [ ] Nexus Savings (Account ID visible, secrets hidden) — manual capture
