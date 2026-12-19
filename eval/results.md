# ProofSheet eval — ProofSheet vs single-shot LLM baseline

Generated: 2026-12-19T08:08:00.911Z · Model: Nexus Auto (open-weight routing) · Datasets: Defra Mar 2024 spend, HM Treasury Jan 2019 spend, NYC 311 sample (1,500 rows)

- **Numeric accuracy (headline within 0.05%):** ProofSheet **18/18** vs single-shot baseline **13/17** (1 question excluded: no parseable answer after 3 attempts)
- **Duplicate trap surfaced** (material duplicate scenario flagged vs baseline explanation mentions duplicates): ProofSheet **4/4** vs baseline **2/3**
- **All traps handled** (duplicates flagged; non-duplicate traps answered correctly): ProofSheet **5/5** vs baseline **3/4**
- **Narrative grounded** (no typed digits): 18/18
- **Average end-to-end latency:** ProofSheet 4051 ms (4.1s, 3–4 Nexus calls) vs baseline 7891 ms (1–3 calls)
- **Total cost across 18 questions:** $0.0419 for ProofSheet
- **Served models (ProofSheet steps):** deepseek-v4p1-flash-1214-ultrafast ×18, glm-5p3 ×1
- **Served models (baseline):** deepseek-v4p1-flash-1214-ultrafast ×17

| ID | Dataset | Question | Expected | ProofSheet | Baseline | ProofSheet ms | Baseline ms | Trap |
| --- | --- | --- | ---: | --- | --- | ---: | ---: | --- |
| D1 | defra | What is the total Amount across all rows in this file? | 411,292,350 | ✅ 411,292,350 | ❌ 410,812,523.75 | 4706 | 2599 | flagged / baseline mentions |
| D2 | defra | Which entity spent the most, and how much was it? | 253,646,584.24 | ✅ 253,646,584.24 | — excluded (no parseable answer) | 4495 | 34260 | flagged / baseline excluded |
| D3 | defra | How many rows are in this file? | 2,249 | ✅ 2,249 | ✅ 2,249 | 4384 | 2330 | flagged / baseline handled |
| D4 | defra | Which Expense Type has the highest total Amount? | 42,992,225.42 | ✅ 42,992,225.42 | ❌  | 3820 | 3997 |  |
| D5 | defra | How much was spent in total with the supplier MICHELMORES LLP? | 16,945,752 | ✅ 16,945,752 | ✅ 16,945,752 | 3998 | 2980 |  |
| D6 | defra | What is the sum of all negative Amount values? | -13,883,343.94 | ✅ -13,883,343.94 | ✅ -13,883,343.94 | 3883 | 1938 |  |
| D7 | defra | What was the largest single payment (maximum Amount), and who received it? | 20,376,695 | ✅ 20,376,695 | ✅ 20,376,695 | 4954 | 2144 |  |
| D8 | defra | What is the average Amount per row? | 182,877.88 | ✅ 182,877.88 | ❌ 182,665 | 4813 | 2550 | flagged / baseline mentions |
| H1 | hmt | What is the total Amount across all rows? | 15,598,956.52 | ✅ 15,598,956.52 | ✅ 15,598,956.52 | 3613 | 1296 |  |
| H2 | hmt | Which entity spent the most, and how much was it? | 14,046,791.26 | ✅ 14,046,791.26 | ✅ 14,046,791.26 | 3436 | 1731 |  |
| H3 | hmt | How many payments are listed in this file? | 58 | ✅ 58 | ✅ 58 | 5624 | 863 |  |
| H4 | hmt | What was the largest single payment, and who received it? | 5,100,000 | ✅ 5,100,000 | ✅ 5,100,000 | 3886 | 952 |  |
| H5 | hmt | Which Account Code Description has the highest total Amount? | 5,100,000 | ✅ 5,100,000 | ❌  | 3368 | 1158 |  |
| N1 | nyc311 | How many requests does the most common complaint type have? | 293 | ✅ 293 | ✅ 293 | 3748 | 39004 |  |
| N2 | nyc311 | How many requests are from the borough of BROOKLYN? | 480 | ✅ 480 | ✅ 480 | 3517 | 12641 |  |
| N3 | nyc311 | How many requests is the agency NYPD handling? | 819 | ✅ 819 | ✅ 819 | 3496 | 36794 |  |
| N4 | nyc311 | How many requests have no closed_date (missing)? | 983 | ✅ 983 | ✅ 983 | 3865 | 2789 | handled / baseline handled |
| N5 | nyc311 | How many distinct complaint types are in this file? | 77 | ✅ 77 | ✅ 77 | 3304 | 18384 |  |

## Notes
- Ground truth is computed deterministically from the bundled CSVs by a reference pandas expression stored in `eval/questions.json`.
- Baseline = same Nexus Auto model given the schema/profile (which includes the duplicate-impact note) and the FULL CSV (every row, not a sample), answering in one shot with no code execution (the usual 'paste your CSV into a chatbot' workflow). It is a deliberately generous baseline: it gets all the data, is told about the trap, gets up to 3 attempts, and is nudged to JSON if it answers in prose.
- Baseline rows that never produced a parseable numeric answer after 3 attempts are excluded from the baseline denominator (shown as '— excluded'), not counted as wrong. ProofSheet is scored on all questions.
- ProofSheet accuracy is measured on the recorded headline only (KPIs and table cells are not accepted as substitutes).
- ProofSheet = plan → code → local pandas execution → validation/repair → grounded narrative → duplicate scenario check.
- Latency is end-to-end wall time through a local Next.js route: 3–4 sequential Nexus calls plus local Pyodide execution.
- Token count, spend and savings are not judging criteria; they are reported for reproducibility.
