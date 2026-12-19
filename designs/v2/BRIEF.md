# Redesign brief — ProofSheet v2

**Product in one paragraph.** ProofSheet is an audit-grade spreadsheet analyst. Drop a messy CSV/XLSX; ask in plain English; get an answer where every number is computed locally in the browser, traced to source rows and the exact code (receipts), and dirty data that changes the answer is flagged and quantified — including a one-click *As recorded* vs *De-duplicated* comparison. Every step is routed by Fireworks Nexus Auto and logged with served model, latency and cost.

**Audience / feeling.** Finance ops and internal audit teams; judged in a 4-minute video by engineers, data leaders and a security architect. It must feel like a high-trust instrument — confident, precise, editorial — not a chat wrapper or an admin dashboard.

**Screens in scope (desktop web, 1440×900 primary, responsive to 390):**
- `L` Landing — hero, dropzone, sample files, real-data example, how it works, eval link.
- `W` Workspace answer — case-file rail (dataset, flags, suggested questions), question bar, live route timeline, discrepancy callout, answer (narrative chips, hero number, KPIs, chart, table), route strip.
- `R` Receipts drawer — fact, source rows, executed code, assumptions.
- `A` Audit trail — route table, plan, flags, code, result JSON, export.
- `E` Eval page — headline stats, head-to-head, results table (owned by teammate; restyle after tokens).

**Same real content for every direction (Defra March 2024 sample):**
- Question: "What is the total Amount across all rows in this file?"
- Narrative: "The total Amount across all rows is £411,292,350, summed over 2,249 rows. That net figure includes 10 negative-amount rows totalling -£13,883,343.94, so gross positive amounts come to £425,175,693.94. Note that the file contains exact duplicate rows, which are included here as recorded."
- Discrepancy: 39 exact duplicate rows shift the headline by +£3,286,500.19 (+0.8%) → de-duplicated £408,005,849.81 over 2,210 rows.
- Flags: 39 exact duplicate rows (material); 1,203 missing Contract Number; 834 missing Project Code; 408 missing VAT; 10 negative Amount values (-£13,883,343.94); name variants.
- Route: plan · deepseek-v4p1-flash-1214-ultrafast · 1.60s → code · 1.15s → narrate · 1.08s → narrate · 0.93s; total 5.02s, $0.00261.
- Eval: 18/18 vs baseline 13/17 (1 excluded), duplicate traps 4/4 vs 2/3.

**Directions to compare:**
- **A — Audit Terminal**: obsidian canvas, acid-lime signal, editorial serif narrative, receipt drawer on warm paper. The instrument for a serious number.
- **B — Editorial Ledger**: ivory paper, oxblood + forest inks, newspaper masthead, marginal notes, footnoted receipts. The financial paper of your spreadsheet.
- **C — Signal**: Swiss poster, white/black/electric cobalt, thick rules, oversized grotesk, hard offset shadows. Data as a public statement.

**Deliverable:** HTML mockups of the workspace answer screen for all three directions (plus landing for the chosen one), rendered to PNG in `designs/v2/<direction>/`, compared, one chosen and implemented in the app.
