import Papa from "papaparse";
import type { Cell, Row } from "./types";

export interface ParsedTable {
  columns: string[];
  rows: Row[];
}

function uniqueHeaders(raw: string[]): string[] {
  const seen = new Map<string, number>();
  return raw.map((h, i) => {
    const base = (h ?? "").replace(/^\uFEFF/, "").replace(/\s+/g, " ").trim() || `Column ${i + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base} (${count + 1})`;
  });
}

function tableFromMatrix(matrix: Cell[][]): ParsedTable {
  const nonEmpty = matrix.filter((r) => r.some((c) => c !== null && c !== undefined && String(c).trim() !== ""));
  if (nonEmpty.length === 0) return { columns: [], rows: [] };
  const columns = uniqueHeaders(nonEmpty[0].map((c) => String(c ?? "")));
  const rows: Row[] = [];
  for (let i = 1; i < nonEmpty.length; i++) {
    const raw = nonEmpty[i];
    const row = { __row: rows.length } as Row;
    columns.forEach((col, c) => {
      const v = raw[c];
      row[col] = v === null || v === undefined ? "" : typeof v === "number" ? v : String(v).trim();
    });
    rows.push(row);
  }
  return { columns, rows };
}

export function decodeTextBuffer(buffer: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder("windows-1252").decode(buffer);
  }
}

export function parseCsvText(text: string): ParsedTable {
  const parsed = Papa.parse<string[]>(text, {
    header: false,
    skipEmptyLines: "greedy",
    dynamicTyping: false,
  });
  const matrix = (parsed.data as unknown as Cell[][]).map((r) => (Array.isArray(r) ? r.map((c) => (c === null || c === undefined ? "" : String(c))) : []));
  return tableFromMatrix(matrix);
}

export async function parseXlsxBuffer(buffer: ArrayBuffer): Promise<ParsedTable> {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(buffer, { type: "array" });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return { columns: [], rows: [] };
  const sheet = wb.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json<Cell[]>(sheet, { header: 1, raw: false, defval: "" });
  return tableFromMatrix(matrix);
}

export async function parseFile(file: File): Promise<ParsedTable> {
  const buffer = await file.arrayBuffer();
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) return parseXlsxBuffer(buffer);
  return parseCsvText(decodeTextBuffer(buffer));
}
