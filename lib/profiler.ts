import { formatValue } from "./format";
import type { ColumnProfile, Currency, Dataset, Flag, Row } from "./types";

const SENTINELS = new Set(["", "not set", "n/a", "na", "null", "none", "-", "--", "unknown", "tbd", "#n/a", "nan"]);
const LEGAL_SUFFIX = /\b(ltd|limited|plc|llp|inc|llc|gmbh|co|corp|corporation|company)\b\.?/g;
const AMOUNT_NAME = /amount|value|total|cost|price|spend|revenue|payment|salary|budget|gbp|usd|eur/i;
const ID_LIKE_NAME = /(^id$|_id$|^bbl$|key|zip|postcode|code$|number$|num$|precinct|district|phone|year$|longitude|latitude|x_coordinate|y_coordinate)/i;

const DATE_SHAPE_RULES: { re: RegExp; shape: (v: string) => string }[] = [
  { re: /^\d{1,2}\/\d{1,2}\/\d{2,4}$/, shape: (v) => v.replace(/\d/g, "9") },
  { re: /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/, shape: (v) => v.replace(/\d/g, "9") },
  { re: /^\d{1,2}-[A-Za-z]{3,9}-\d{2,4}$/, shape: (v) => v.replace(/\d/g, "9") },
  { re: /^\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}$/, shape: (v) => v.replace(/\d/g, "9") },
  { re: /^[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}$/, shape: (v) => v.replace(/\d/g, "9") },
  { re: /^\d{1,2}\.\d{1,2}\.\d{4}$/, shape: (v) => v.replace(/\d/g, "9") },
];

function isSentinel(raw: string): boolean {
  return SENTINELS.has(raw.trim().toLowerCase());
}

export function parseNumber(raw: string): number | null {
  let s = raw.trim();
  if (s === "") return null;
  let negative = false;
  if (/^\(.*\)$/.test(s)) {
    negative = true;
    s = s.slice(1, -1);
  }
  s = s.replace(/[£$€,\s]/g, "").replace(/%$/, "");
  if (s.startsWith("-")) {
    negative = !negative;
    s = s.slice(1);
  } else if (s.startsWith("+")) {
    s = s.slice(1);
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return negative ? -n : n;
}

function dateShape(value: string): string | null {
  const v = value.trim();
  for (const rule of DATE_SHAPE_RULES) if (rule.re.test(v)) return rule.shape(v);
  return null;
}

export function normalizeCategory(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(LEGAL_SUFFIX, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function inferCurrency(rows: Row[], columns: string[], name: string, explicit?: Currency): Currency {
  if (explicit) return explicit;
  if (/gbp|£/.test(name)) return "GBP";
  for (const row of rows.slice(0, 200)) {
    for (const col of columns) {
      const v = String(row[col] ?? "");
      if (v.includes("£") || /\bGBP\b/.test(v)) return "GBP";
      if (v.includes("€") || /\bEUR\b/.test(v)) return "EUR";
      if (v.includes("$") || /\bUSD\b/.test(v)) return "USD";
    }
  }
  return "USD";
}

function columnProfile(rows: Row[], col: string): ColumnProfile {
  const values = rows.map((r) => String(r[col] ?? "").trim());
  let missing = 0;
  let sentinelMissing = 0;
  const present: string[] = [];
  for (const v of values) {
    if (isSentinel(v)) {
      missing++;
      if (v !== "") sentinelMissing++;
    } else {
      present.push(v);
    }
  }
  const samples: string[] = [];
  const seen = new Set<string>();
  for (const v of present) {
    if (!seen.has(v)) {
      seen.add(v);
      samples.push(v.length > 48 ? `${v.slice(0, 45)}…` : v);
      if (samples.length >= 3) break;
    }
  }
  const base: ColumnProfile = {
    name: col,
    type: "text",
    missing,
    sentinelMissing,
    distinct: new Set(present).size,
    samples,
  };
  if (present.length === 0) return { ...base, type: "empty" };

  const nums = present.map(parseNumber).filter((n): n is number => n !== null);
  if (nums.length / present.length >= 0.8) {
    let min = Infinity;
    let max = -Infinity;
    let sum = 0;
    let negatives = 0;
    for (const n of nums) {
      if (n < min) min = n;
      if (n > max) max = n;
      sum += n;
      if (n < 0) negatives++;
    }
    return { ...base, type: "number", numeric: { min, max, sum, negatives } };
  }

  const formatCounts = new Map<string, number>();
  for (const v of present) {
    const shape = dateShape(v);
    if (shape) formatCounts.set(shape, (formatCounts.get(shape) ?? 0) + 1);
  }
  const dateMatches = [...formatCounts.values()].reduce((a, b) => a + b, 0);
  if (dateMatches / present.length >= 0.8) {
    const dateFormats = [...formatCounts.entries()].map(([pattern, count]) => ({ pattern, count })).sort((a, b) => b.count - a.count);
    let dateOrder: string | undefined;
    if (dateFormats.some((f) => f.pattern === "99/99/9999")) {
      let firstOver12 = 0;
      let secondOver12 = 0;
      for (const v of present) {
        const m = /^(\d{1,2})\/(\d{1,2})\/\d{2,4}$/.exec(v.trim());
        if (!m) continue;
        if (Number(m[1]) > 12) firstOver12++;
        if (Number(m[2]) > 12) secondOver12++;
      }
      dateOrder = firstOver12 > 0 && secondOver12 === 0 ? "DD/MM/YYYY (day first)" : secondOver12 > 0 && firstOver12 === 0 ? "MM/DD/YYYY (month first)" : "slash dates, day/month order ambiguous";
    }
    return { ...base, type: "date", dateFormats, dateOrder };
  }

  if (base.distinct >= 2 && base.distinct <= 400) {
    const groups = new Map<string, Map<string, number>>();
    const rowCounts = new Map<string, number>();
    for (const v of present) {
      const key = normalizeCategory(v);
      if (!key) continue;
      const inner = groups.get(key) ?? new Map<string, number>();
      inner.set(v, (inner.get(v) ?? 0) + 1);
      groups.set(key, inner);
      rowCounts.set(key, (rowCounts.get(key) ?? 0) + 1);
    }
    const variants: NonNullable<ColumnProfile["variants"]> = [];
    for (const [normalized, inner] of groups) {
      if (inner.size > 1) variants.push({ normalized, raw: [...inner.keys()].slice(0, 5), rows: rowCounts.get(normalized) ?? 0 });
    }
    if (variants.length > 0) {
      variants.sort((a, b) => b.rows - a.rows);
      return { ...base, variants: variants.slice(0, 5) };
    }
  }
  return base;
}

function pickAmountColumn(profile: ColumnProfile[]): string | undefined {
  const numeric = profile.filter((p) => p.type === "number" && p.numeric);
  if (numeric.length === 0) return undefined;
  const named = numeric.filter((p) => AMOUNT_NAME.test(p.name));
  if (named.length > 0) return named.sort((a, b) => Math.abs(b.numeric?.sum ?? 0) - Math.abs(a.numeric?.sum ?? 0))[0].name;
  const pool = numeric.filter((p) => !ID_LIKE_NAME.test(p.name));
  if (pool.length === 0) return undefined;
  return pool.sort((a, b) => Math.abs(b.numeric?.sum ?? 0) - Math.abs(a.numeric?.sum ?? 0))[0].name;
}

function rowKey(row: Row, columns: string[]): string {
  return columns.map((c) => String(row[c] ?? "").trim()).join("\u0001");
}

function buildPromptProfile(columns: string[], profile: ColumnProfile[], flags: Flag[], rows: Row[], amountColumn?: string): string {
  const render = (sampleCount: number, maxSampleLen: number): string => {
    const lines: string[] = [];
    lines.push(`Rows: ${rows.length}. Columns (exact names):`);
    for (const p of profile) {
      const bits = [`${p.name} [${p.type}]`];
      if (p.missing > 0) bits.push(`missing=${p.missing}${p.sentinelMissing > 0 ? ` (sentinels e.g. "Not set": ${p.sentinelMissing})` : ""}`);
      if (p.type === "number" && p.numeric) bits.push(`range ${p.numeric.min}..${p.numeric.max}, negatives=${p.numeric.negatives}`);
      if (p.type === "date" && p.dateFormats) bits.push(`formats: ${p.dateFormats.map((f) => `${f.pattern}×${f.count}`).join(", ")}${p.dateOrder ? `; ${p.dateOrder}` : ""}`);
      if (p.samples.length > 0 && sampleCount > 0) {
        const shown = p.samples.slice(0, sampleCount).map((s) => JSON.stringify(s.length > maxSampleLen ? `${s.slice(0, maxSampleLen)}…` : s));
        bits.push(`samples: ${shown.join(", ")}`);
      }
      lines.push(`- ${bits.join("; ")}`);
    }
    if (amountColumn) lines.push(`Amount column: ${JSON.stringify(amountColumn)}.`);
    const dataFlags = flags.filter((f) => f.kind !== "variants").map((f) => `${f.title}: ${f.detail}`);
    if (dataFlags.length > 0) lines.push(`Data-quality notes: ${dataFlags.join(" | ")}`);
    return lines.join("\n");
  };
  const full = render(3, 40);
  if (full.length <= 3600) return full;
  const compact = render(1, 24);
  return compact.length > 3600 ? `${compact.slice(0, 3550)}\n…(truncated)` : compact;
}

export interface ProfileOptions {
  currency?: Currency;
  name?: string;
}

export function profileDataset(rows: Row[], columns: string[], opts: ProfileOptions = {}): Dataset {
  const profile = columns.map((c) => columnProfile(rows, c));
  const amountColumn = pickAmountColumn(profile);
  const currency = inferCurrency(rows, columns, opts.name ?? "", opts.currency);
  const flags: Flag[] = [];

  const groups = new Map<string, number[]>();
  rows.forEach((row, i) => {
    const key = rowKey(row, columns);
    const list = groups.get(key) ?? [];
    list.push(i);
    groups.set(key, list);
  });
  const dupGroups = [...groups.values()].filter((g) => g.length > 1);
  const extraCopyRows: number[] = [];
  const allCopyRows: number[] = [];
  for (const g of dupGroups) {
    allCopyRows.push(...g);
    extraCopyRows.push(...g.slice(1));
  }
  let dedupedRows: Row[] = rows;
  if (extraCopyRows.length > 0) {
    const drop = new Set(extraCopyRows);
    dedupedRows = rows.filter((_, i) => !drop.has(i));
    const amountIdx = amountColumn ? columns.indexOf(amountColumn) : -1;
    let dupAmount = 0;
    let totalAmount = 0;
    if (amountIdx >= 0) {
      for (const i of extraCopyRows) {
        const n = parseNumber(String(rows[i][amountColumn!] ?? ""));
        if (n !== null) dupAmount += n;
      }
      for (const r of rows) {
        const n = parseNumber(String(r[amountColumn!] ?? ""));
        if (n !== null) totalAmount += n;
      }
    }
    const sharePct = totalAmount !== 0 ? (dupAmount / Math.abs(totalAmount)) * 100 : 0;
    const groupWord = dupGroups.length === 1 ? "row group appears" : "row groups appear";
    const copyWord = extraCopyRows.length === 1 ? "extra copy" : "extra copies";
    const detail =
      amountIdx >= 0
        ? `${dupGroups.length} ${groupWord} more than once (${extraCopyRows.length} ${copyWord}). Duplicate copies add ${formatValue(dupAmount, "currency", currency)} to ${amountColumn} (${sharePct.toFixed(1)}% of the recorded total).`
        : `${dupGroups.length} ${groupWord} more than once (${extraCopyRows.length} ${copyWord}).`;
    flags.push({
      id: "duplicates",
      kind: "duplicates",
      severity: "material",
      title: `${extraCopyRows.length} exact duplicate row${extraCopyRows.length === 1 ? "" : "s"}`,
      detail,
      evidenceRows: allCopyRows.slice(0, 200),
      impact: amountIdx >= 0 ? { amountColumn: amountColumn!, amount: dupAmount, sharePct } : undefined,
    });
  }

  for (const p of profile) {
    if (p.type === "date" && p.dateFormats && p.dateFormats.length > 1) {
      const minority = p.dateFormats.slice(1);
      const minorityCount = minority.reduce((a, b) => a + b.count, 0);
      const evidence: number[] = [];
      const minorityShapes = new Set(minority.map((m) => m.pattern));
      rows.forEach((r, i) => {
        const shape = dateShape(String(r[p.name] ?? ""));
        if (shape && minorityShapes.has(shape)) evidence.push(i);
      });
      flags.push({
        id: `date_formats:${p.name}`,
        kind: "date_formats",
        severity: "material",
        title: `Mixed date formats in ${p.name}`,
        detail: `${p.name} mixes ${p.dateFormats.map((f) => `${f.pattern} (${f.count})`).join(" and ")}; ${minorityCount} row${minorityCount === 1 ? "" : "s"} use a different format and can silently fail to parse.`,
        evidenceRows: evidence.slice(0, 200),
      });
    }
  }

  if (amountColumn) {
    const p = profile.find((x) => x.name === amountColumn)!;
    if (p.missing > 0) {
      const evidence = rows.filter((r) => isSentinel(String(r[amountColumn] ?? ""))).map((r) => r.__row);
      flags.push({
        id: `missing:${amountColumn}`,
        kind: "missing",
        severity: "material",
        title: `${p.missing} missing value${p.missing === 1 ? "" : "s"} in ${amountColumn}`,
        detail: `${p.missing} of ${rows.length} rows have no usable ${amountColumn}${p.sentinelMissing > 0 ? ` (${p.sentinelMissing} use placeholder text such as "Not set")` : ""}. They are excluded from any sum unless stated.`,
        evidenceRows: evidence.slice(0, 200),
      });
    }
    if (p.numeric && p.numeric.negatives > 0) {
      const evidence = rows.filter((r) => (parseNumber(String(r[amountColumn] ?? "")) ?? 0) < 0).map((r) => r.__row);
      let negSum = 0;
      for (const i of evidence) negSum += parseNumber(String(rows[i][amountColumn] ?? "")) ?? 0;
      flags.push({
        id: `negatives:${amountColumn}`,
        kind: "negatives",
        severity: "info",
        title: `${p.numeric.negatives} negative ${amountColumn} value${p.numeric.negatives === 1 ? "" : "s"}`,
        detail: `Negative amounts total ${formatValue(negSum, "currency", currency)} (credits, refunds or reversals). Totals include them unless excluded.`,
        evidenceRows: evidence.slice(0, 200),
      });
    }
  }

  // Integrity checks: the silent failure classes that change reported numbers without raising an error.
  const ROW_LIMITS = [65_536, 1_048_576];
  const limit = ROW_LIMITS.find((l) => rows.length === l);
  if (limit !== undefined) {
    flags.push({
      id: "truncation",
      kind: "truncation",
      severity: "material",
      title: `Row count sits exactly on the ${limit.toLocaleString()}-row limit`,
      detail: `The file has exactly ${limit.toLocaleString()} rows — the ${limit === 65_536 ? "legacy .xls" : ".xlsx"} row limit. When a source file exceeds that limit, the extra rows are dropped with no error. Confirm the source really stops here.`,
      evidenceRows: [],
    });
  }

  const headerLower = columns.map((c) => c.trim().toLowerCase());
  const needMatches = Math.max(3, Math.ceil(columns.length * 0.6));
  const headerRepeat: number[] = [];
  rows.forEach((r, i) => {
    let matches = 0;
    columns.forEach((c, ci) => {
      if (String(r[c] ?? "").trim().toLowerCase() === headerLower[ci]) matches++;
    });
    if (matches >= needMatches) headerRepeat.push(i);
  });
  if (headerRepeat.length > 0) {
    flags.push({
      id: "header_repeat",
      kind: "header_repeat",
      severity: "material",
      title: `${headerRepeat.length} row${headerRepeat.length === 1 ? "" : "s"} repeat the header inside the data`,
      detail: `A repeated header row is a classic copy-paste artifact. Row counts and category totals double-count unless those rows are excluded.`,
      evidenceRows: headerRepeat.slice(0, 200),
    });
  }

  if (amountColumn) {
    const isGrandTotal = (v: string) => /^grand\s+total$/i.test(v.trim());
    const isTotal = (v: string) => /^total$/i.test(v.trim());
    const labelCol = columns.find((c) => c !== amountColumn && rows.some((r, i) => isGrandTotal(String(r[c] ?? "")) || (i === rows.length - 1 && isTotal(String(r[c] ?? "")))));
    const totalIdx = labelCol ? rows.findIndex((r, i) => isGrandTotal(String(r[labelCol] ?? "")) || (i === rows.length - 1 && isTotal(String(r[labelCol] ?? "")))) : -1;
    if (labelCol && totalIdx >= 0) {
      const stated = parseNumber(String(rows[totalIdx][amountColumn] ?? ""));
      let sumOthers = 0;
      let counted = 0;
      rows.forEach((r, i) => {
        if (i === totalIdx) return;
        if (isGrandTotal(String(r[labelCol] ?? "")) || isTotal(String(r[labelCol] ?? ""))) return;
        const n = parseNumber(String(r[amountColumn] ?? ""));
        if (n !== null) {
          sumOthers += n;
          counted++;
        }
      });
      if (stated !== null && counted > 1) {
        const diff = stated - sumOthers;
        const pct = Math.abs(sumOthers) > 1e-9 ? (diff / Math.abs(sumOthers)) * 100 : 0;
        if (Math.abs(pct) > 0.5 || Math.abs(diff) > 1) {
          flags.push({
            id: `total_mismatch:${labelCol}`,
            kind: "total_mismatch",
            severity: "material",
            title: `Stated total does not reconcile`,
            detail: `The total row says ${formatValue(stated, "currency", currency)} but the other ${counted} rows sum to ${formatValue(sumOthers, "currency", currency)} — ${diff >= 0 ? "+" : "−"}${formatValue(Math.abs(diff), "currency", currency)} (${pct >= 0 ? "+" : "−"}${Math.abs(pct).toFixed(2)}%). A one-cell or range error in a total row is how spreadsheets quietly mislead.`,
            evidenceRows: [totalIdx],
          });
        }
      }
    }
  }

  const missingCandidates = profile
    .filter((p) => p.name !== amountColumn && p.missing / rows.length >= 0.05 && p.missing > 0 && p.type !== "empty")
    .sort((a, b) => b.missing - a.missing)
    .slice(0, 4);
  for (const p of missingCandidates) {
    const evidence = rows.filter((r) => isSentinel(String(r[p.name] ?? ""))).map((r) => r.__row);
    flags.push({
      id: `missing:${p.name}`,
      kind: "missing",
      severity: p.type === "date" ? "material" : "info",
      title: `${p.missing} missing value${p.missing === 1 ? "" : "s"} in ${p.name}`,
      detail: `${p.missing} of ${rows.length} rows (${Math.round((p.missing / rows.length) * 100)}%) have no ${p.name}${p.sentinelMissing > 0 ? `; ${p.sentinelMissing} contain placeholder text such as "Not set"` : ""}.`,
      evidenceRows: evidence.slice(0, 200),
    });
  }

  const variantCols = profile
    .filter((p) => p.variants && p.variants.length > 0)
    .sort((a, b) => (b.variants?.[0]?.rows ?? 0) - (a.variants?.[0]?.rows ?? 0))
    .slice(0, 2);
  for (const p of variantCols) {
    const top = p.variants![0];
    const evidence = rows
      .filter((r) => {
        const v = String(r[p.name] ?? "").trim();
        return top.raw.includes(v);
      })
      .map((r) => r.__row);
    flags.push({
      id: `variants:${p.name}`,
      kind: "variants",
      severity: "info",
      title: `Name variants in ${p.name}`,
      detail: `${top.raw.map((r) => `"${r}"`).join(" vs ")} look like the same value (${top.rows} rows). Grouping treats them separately unless normalized.`,
      evidenceRows: evidence.slice(0, 200),
    });
  }

  const order: Record<Flag["kind"], number> = { duplicates: 0, truncation: 1, header_repeat: 2, total_mismatch: 3, date_formats: 4, missing: 5, negatives: 6, variants: 7 };
  flags.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === "material" ? -1 : 1;
    return order[a.kind] - order[b.kind];
  });

  const promptProfile = buildPromptProfile(columns, profile, flags, rows, amountColumn);
  return {
    id: opts.name ?? "dataset",
    name: opts.name ?? "dataset",
    rows,
    columns,
    profile,
    flags,
    amountColumn,
    currency,
    dedupedRows,
    duplicateRowCount: extraCopyRows.length,
    promptProfile,
  };
}
