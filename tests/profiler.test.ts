import assert from "node:assert/strict";
import { test } from "node:test";
import { profileDataset, parseNumber, normalizeCategory } from "../lib/profiler";
import type { Row } from "../lib/types";

function makeRows(columns: string[], data: (string | number)[][]): Row[] {
  return data.map((vals, i) => {
    const row = { __row: i } as Row;
    columns.forEach((c, ci) => {
      row[c] = vals[ci];
    });
    return row;
  });
}

test("parseNumber handles currency, thousands separators, parentheses and rejects text", () => {
  assert.equal(parseNumber("£1,234.50"), 1234.5);
  assert.equal(parseNumber("(2,000)"), -2000);
  assert.equal(parseNumber("-13,883,343.94"), -13883343.94);
  assert.equal(parseNumber("Not set"), null);
  assert.equal(parseNumber(""), null);
});

test("normalizeCategory folds case, punctuation and legal suffixes", () => {
  assert.equal(normalizeCategory("Acme & Sons Limited"), "acme and sons");
  assert.equal(normalizeCategory("ACME AND SONS"), "acme and sons");
});

test("exact duplicates are detected with their amount impact", () => {
  const columns = ["Supplier", "Amount"];
  const rows = makeRows(columns, [
    ["Acme", 100],
    ["Beta", 50],
    ["Acme", 100],
    ["Gamma", 25],
  ]);
  const ds = profileDataset(rows, columns, { currency: "GBP" });
  assert.equal(ds.duplicateRowCount, 1);
  assert.equal(ds.dedupedRows.length, 3);
  const flag = ds.flags.find((f) => f.kind === "duplicates");
  assert.ok(flag, "duplicate flag missing");
  assert.equal(flag?.severity, "material");
  assert.equal(flag?.impact?.amount, 100);
  assert.deepEqual(flag?.evidenceRows.sort(), [0, 2]);
});

test("a clean dataset produces no flags", () => {
  const columns = ["Supplier", "Amount"];
  const rows = makeRows(columns, [
    ["Acme", 100],
    ["Beta", 50],
  ]);
  const ds = profileDataset(rows, columns, { currency: "USD" });
  assert.equal(ds.flags.length, 0);
  assert.equal(ds.amountColumn, "Amount");
});

test("truncation is flagged at the legacy .xls row limit", () => {
  const columns = ["Supplier", "Amount"];
  const rows = makeRows(columns, Array.from({ length: 65_536 }, (_, i) => [`S${i}`, i]));
  const ds = profileDataset(rows, columns);
  const flag = ds.flags.find((f) => f.kind === "truncation");
  assert.ok(flag, "truncation flag missing");
  assert.equal(flag?.severity, "material");
});

test("repeated header rows are flagged", () => {
  const columns = ["Supplier", "Category", "Amount"];
  const rows = makeRows(columns, [
    ["Acme", "A", 10],
    ["Supplier", "Category", "Amount"],
    ["Beta", "B", 20],
  ]);
  const ds = profileDataset(rows, columns);
  const flag = ds.flags.find((f) => f.kind === "header_repeat");
  assert.ok(flag, "header repeat flag missing");
  assert.deepEqual(flag?.evidenceRows, [1]);
});

test("a total row that does not reconcile is flagged", () => {
  const columns = ["Item", "Amount"];
  const rows = makeRows(columns, [
    ["A", 100],
    ["B", 200],
    ["Grand Total", 250],
  ]);
  const ds = profileDataset(rows, columns, { currency: "GBP" });
  const flag = ds.flags.find((f) => f.kind === "total_mismatch");
  assert.ok(flag, "total mismatch flag missing");
  assert.equal(flag?.evidenceRows[0], 2);
});

test("a total row that reconciles is not flagged", () => {
  const columns = ["Item", "Amount"];
  const rows = makeRows(columns, [
    ["A", 100],
    ["B", 200],
    ["Grand Total", 300],
  ]);
  const ds = profileDataset(rows, columns);
  assert.equal(ds.flags.find((f) => f.kind === "total_mismatch"), undefined);
});

test("mixed date formats are flagged as material", () => {
  const columns = ["Date", "Amount"];
  const rows = makeRows(columns, [
    ["01/03/2024", 10],
    ["2024-03-02", 10],
    ["03-Mar-2024", 10],
  ]);
  const ds = profileDataset(rows, columns);
  const flag = ds.flags.find((f) => f.kind === "date_formats");
  assert.ok(flag, "date format flag missing");
  assert.equal(flag?.severity, "material");
});
