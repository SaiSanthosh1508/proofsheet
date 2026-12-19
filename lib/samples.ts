import type { SampleMeta } from "./types";

export const SAMPLES: SampleMeta[] = [
  {
    id: "defra",
    name: "Defra spend · Mar 2024",
    file: "defra-spend-march-2024.csv",
    description: "UK government spending over £25,000 published by Defra.",
    rows: 2249,
    sourceUrl: "https://www.gov.uk/government/publications/defra-spending-over-25000-march-2024",
    license: "Open Government Licence v3.0",
    currency: "GBP",
    traps: ["39 exact duplicate rows", "53% missing contract numbers", "10 negative amounts"],
  },
  {
    id: "hmt",
    name: "HM Treasury spend · Jan 2019",
    file: "hmt-spend-jan-2019.csv",
    description: "HM Treasury spending over £25,000 for January 2019.",
    rows: 58,
    sourceUrl: "https://www.gov.uk/government/publications/hm-treasury-spending-over-25000-january-2019",
    license: "Open Government Licence v3.0",
    currency: "GBP",
    traps: ["Name variants in cost centres", "Comma-formatted amounts"],
  },
  {
    id: "nyc311",
    name: "NYC 311 requests · sample",
    file: "nyc311-sample.csv",
    description: "The 1,500 most recent NYC 311 service requests.",
    rows: 1500,
    sourceUrl: "https://data.cityofnewyork.us/Social-Services/311-Service-Requests-from-2010-to-Present/erm2-nwe9",
    license: "NYC Open Data",
    currency: "USD",
    traps: ["44 columns, many mostly empty", "Dates are timestamps"],
  },
];

export const SUGGESTED_QUESTIONS: Record<string, string[]> = {
  defra: [
    "What is the total Amount across all rows in this file?",
    "Break the total Amount down by Expense Type.",
    "Which entity spent the most?",
    "Who are the top 10 suppliers by total Amount?",
  ],
  hmt: [
    "What is the total Amount across all rows?",
    "Which entity spent the most?",
    "What are the five largest payments and who received them?",
    "Break total spend down by Account Code Description.",
  ],
  nyc311: [
    "Which complaint type has the most requests?",
    "Which borough has the most requests, and what share is that?",
    "What share of requests are closed, and how many are still open?",
    "Which agency handles the most requests?",
  ],
};

export const SAMPLE_AI_ANSWERS: Record<string, string> = {
  defra:
    "Defra's March 2024 spend file totals £410,812,523.75 across 2,249 rows. The average Amount per row was £182,665.00, and 10 rows had negative amounts totalling −£13,883,343.94. The largest single payment was £20,376,695 to the Department for Levelling Up. There were 39 exact duplicate rows, and spending grew 4.2% year on year.",
};

/** Compact CSV preview for the one-shot "live AI answer" baseline (profile + sample rows, no code execution). */
export function csvSampleRows(rows: Record<string, unknown>[], columns: string[], n = 20): string {
  const esc = (v: unknown) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [columns.map(esc).join(",")];
  for (const r of rows.slice(0, n)) lines.push(columns.map((c) => esc(r[c])).join(","));
  return lines.join("\n");
}

export function suggestQuestions(sampleId: string | undefined, columns: string[]): string[] {
  if (sampleId && SUGGESTED_QUESTIONS[sampleId]) return SUGGESTED_QUESTIONS[sampleId];
  const lower = columns.map((c) => c.toLowerCase());
  const out: string[] = [];
  const amount = columns.find((c) => /amount|value|total|cost|price|revenue|spend|sales/i.test(c));
  const cat = columns.find((c) => /category|type|region|country|supplier|vendor|product|segment|status|department|entity|group/i.test(c));
  const date = columns.find((c) => /date|month|year|created|time/i.test(c));
  if (amount) out.push(`What is the total ${amount}?`);
  if (amount && cat) out.push(`Which ${cat} has the highest total ${amount}?`);
  if (cat) out.push(`How many rows are there per ${cat}, and which is most common?`);
  if (date && amount) out.push(`Show total ${amount} over time by month.`);
  if (out.length === 0) {
    out.push(`How many rows are in this dataset?`);
    if (lower.length > 0) out.push(`What are the most common values in ${columns[0]}?`);
  }
  return out.slice(0, 4);
}
