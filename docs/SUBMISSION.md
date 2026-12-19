# Submission packet — ProofSheet

Deadline: **Mon 21 Dec 2026, 04:59 UTC = 10:29 AM IST**. Target: submit **Sunday evening IST** (18 hours early).

## 1. Project details (dashboard → Open project)

**Project name:** `ProofSheet`

**Project description (176 / 180 chars):**
> Finance and audit teams ask messy spreadsheets questions in plain English. ProofSheet computes numbers locally, cites source rows, and flags dirty data that changes the answer.

**Public GitHub repository:** https://github.com/santhosh-latentforce/proofsheet

**Live project URL:** https://quick-dune-iyican5.tmp.now — claimed Vercel production deployment (verified 200 for `/`, `/eval`, `/pyodide/pyodide.js`, datasets, `/eval-results.json`, and `POST /api/nexus` → served `deepseek-v4p1-flash-1214-ultrafast`)

**Technologies and prior work (≤1000 chars):**
> Built from scratch during build week (19–20 Dec 2026) with OpenCode connected to Fireworks Nexus (`nexus opencode`, model `auto`, open-weight models only). No starter repo or prior code was used.
> Stack: Next.js 16, React 19, TypeScript, Tailwind CSS v4, Geist fonts, Recharts, lucide-react, PapaParse (CSV), SheetJS (XLSX), Pyodide (Python 3.14 + pandas 3.0 running in the browser), tsx for scripts.
> Server: one Next.js route (`/api/nexus`) proxying Fireworks `chat/completions` with `model: "auto"`; the API key stays server-side.
> Datasets (bundled, public): Defra spending over £25,000 March 2024 (OGL v3.0, re-encoded UTF-8), HM Treasury spending over £25,000 January 2019 (OGL v3.0), NYC 311 service requests sample of 1,500 rows (NYC Open Data). Eval questions and ground-truth pandas references are in `eval/questions.json`.
> AI assistance disclosed: code written with OpenCode + Nexus Auto; demo video narrated by the builder in his own voice.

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
- Suggested hero run: Defra Mar 2024 sample → *"What is the total Amount across all rows in this file?"* → grounded answer → duplicate banner (+£3,286,500.19 / +0.8%) → toggle De-duplicated (£408,005,849.81) → click chip → receipt (source rows + code) → Audit trail route table → `/eval` page numbers.

## 6. Review + submit (tab 5)

- [ ] Project details saved (name, description, repo URL, live URL, technologies note, paid APIs = yes)
- [ ] Demo video recorded + selected take
- [ ] Nexus Account ID + usage note + two screenshots
- [ ] Social profiles completed or marked none
- [ ] Click **"I'm ready to submit"**
- [ ] Click **Submit** (before Sunday 21:00 IST; hard deadline Mon 10:29 IST)

## 7. Live URL deployment

**Live URL:** https://quick-dune-iyican5.tmp.now — claimed Vercel production deployment (project under `saisanthosh1508`). Verified: `/`, `/eval`, `/pyodide/pyodide.js`, bundled datasets, `/eval-results.json` and `POST /api/nexus` all return 200 (API served `deepseek-v4p1-flash-1214-ultrafast` → "pong").

If a redeploy is needed after further commits:

```bash
cd /Users/saisanthosh/Documents/nexus-hackathon
npx vercel --prod --yes --env FIREWORKS_API_KEY="$(python3 -c "import json;print(json.load(open('$HOME/.config/opencode/opencode.json'))['provider']['nexus-fireworks']['options']['apiKey'])")"
```

Re-verify after any deploy: landing 200, `/pyodide/pyodide.js` 200, `/eval` loads the frozen results, `POST /api/nexus` returns content + `servedModel`. Keep README + dashboard live URL in sync.

## 8. Proof screenshots (docs/screenshots/, 1440×900, dark Audit Terminal UI)

- [x] `01-landing.png` — landing with real-data paper specimen (recorded £411,292,350 vs de-duplicated £408,005,849.81; £479,826 baseline miss)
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
