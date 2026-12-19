import assert from "node:assert/strict";
import { test } from "node:test";
import { formatAxis, formatCost, formatModelName, formatMs, formatValue, rowNumberLabel } from "../lib/format";
import { parseCsvText, decodeTextBuffer } from "../lib/parse";

test("formatValue renders currency, percent, number and text", () => {
  assert.equal(formatValue(411292350, "currency", "GBP"), "£411,292,350");
  assert.equal(formatValue(408005849.81, "currency", "GBP"), "£408,005,849.81");
  assert.equal(formatValue(-13883343.94, "currency", "GBP"), "-£13,883,343.94");
  assert.equal(formatValue(12.5, "percent", "USD"), "12.50%");
  assert.equal(formatValue(2249, "number", "USD"), "2,249");
  assert.equal(formatValue("DEFRA", "text", "USD"), "DEFRA");
});

test("formatAxis compacts large numbers", () => {
  assert.equal(formatAxis(411292350, "currency", "GBP"), "£411M");
  assert.equal(formatAxis(1200, "number", "USD"), "1.2k");
});

test("formatCost and formatMs stay readable at small and large values", () => {
  assert.equal(formatCost(0.00018), "$0.00018");
  assert.equal(formatCost(0.0419), "$0.0419");
  assert.equal(formatMs(860), "860ms");
  assert.equal(formatMs(4051), "4.05s");
});

test("formatModelName strips provider paths and row labels match spreadsheet rows", () => {
  assert.equal(formatModelName("accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast"), "deepseek-v4p1-flash-1214-ultrafast");
  assert.equal(rowNumberLabel(0), "Row 2");
});

test("CSV parser trims headers, dedupes names and keeps empty cells", () => {
  const { columns, rows } = parseCsvText("Supplier , Amount\nAcme,100\nBeta,\n");
  assert.deepEqual(columns, ["Supplier", "Amount"]);
  assert.equal(rows.length, 2);
  assert.equal(rows[1]["Amount"], "");
  assert.equal(rows[1].__row, 1);
});

test("CSV parser keeps a row that repeats header names", () => {
  const { columns, rows } = parseCsvText("A,B,C\n1,2,3\nA,B,C\n4,5,6\n");
  assert.equal(columns.length, 3);
  assert.equal(rows.length, 3);
  assert.equal(rows[1]["A"], "A");
});

test("decodeTextBuffer falls back to windows-1252 for non-UTF-8 files", () => {
  const bytes = new Uint8Array([0x4d, 0xf6, 0x6c, 0x6f]); // "Mölo" in cp1252
  const text = decodeTextBuffer(bytes.buffer as ArrayBuffer);
  assert.equal(text, "Mölo");
});
