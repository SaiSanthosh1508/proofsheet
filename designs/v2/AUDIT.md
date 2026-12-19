# UI audit — ProofSheet v1 (before redesign)

Reviewed: landing (`/`), workspace answer, receipts drawer, audit trail, data tab, `/eval`.

## Concrete faults

**Palette / mood** — Warm beige + muted emerald everywhere reads like a generic Tailwind SaaS template. Low contrast between paper, card and panel; nothing is electric or memorable. No dark surface for the one place where focus matters (the answer).

**Hierarchy** — The hero (the answer number and its discrepancy) competes with: scenario banner, narrative, headline box, 3 KPI tiles, chart card, table, method notes, footer strip, route bar. Everything is the same size and weight. The number should be the loudest thing on screen.

**Boxes** — Cards inside cards: dataset card, flags card, suggested-questions card, composer card, stepper card, answer card containing banner + headline box + KPI tiles + chart + table + notes. Borders everywhere, radius everywhere. Reads as an admin dashboard, not a product.

**Words doing layout's job** — "Checked locally before any model runs…", "Same code, run on both versions…", "Each pipeline step is a separate call…". Explanatory paragraphs fill space that hierarchy should own. Move detail into the receipts/audit surfaces, keep one-line labels.

**Type** — Numbers are Geist Mono at 19–40px with no strong scale jump; serif accent only appears on the landing hero. No editorial contrast in the workspace. Uppercase micro-labels are timid (10.5px, low contrast).

**Signature** — None. The receipts drawer is a white sheet with a table; the duplicate warning is a yellow banner; the route log is a row of grey chips. The three things that make ProofSheet different (grounded number, discrepancy, receipts) don't *look* different from any other tool.

**Landing** — Centered hero + dropzone card + 3 sample cards + 3-step strip = the default AI SaaS template. No product visual above the fold; the real-data example is a thin amber strip.

**Motion** — Only fade-up on mount and a spinner. No number transitions on scenario toggle, no trace animation in the pipeline, no receipt reveal.

## What must not break

- Local compute / privacy claims and the exact Defra numbers (£411,292,350 recorded, £408,005,849.81 de-duplicated, +£3,286,500.19 / +0.8%, 39 duplicate rows).
- Narrative placeholder chips (click → receipt), scenario toggle, audit trail, data tab, export .md, route log with served model/latency/cost.
- Accessibility: contrast ≥ 4.5:1 for body text, focus states, keyboard close on drawer, reduced motion respected.
- One-codebase implementation in Next.js + Tailwind v4 tokens; `/eval` page stays in sync.
