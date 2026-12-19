"use client";

import { formatValue } from "@/lib/format";
import type { Currency, TableSpec } from "@/lib/types";

interface ResultTableProps {
  table: TableSpec;
  currency: Currency;
}

export default function ResultTable({ table, currency }: ResultTableProps) {
  return (
    <div className="thin-scroll max-h-[320px] overflow-auto rounded-xl border border-line">
      <table className="w-full border-collapse text-[12.5px]">
        <thead className="sticky top-0 z-10 bg-paper-2/95 backdrop-blur">
          <tr>
            {table.columns.map((c) => (
              <th
                key={c.key}
                className={`whitespace-nowrap border-b border-line px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted ${
                  c.format === "text" ? "text-left" : "text-right"
                }`}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i} className="border-b border-line/60 last:border-b-0 hover:bg-paper/60">
              {table.columns.map((c) => {
                const v = row[c.key];
                const isNum = c.format !== "text";
                return (
                  <td key={c.key} className={`whitespace-nowrap px-3 py-2 ${isNum ? "mono text-right text-ink" : "max-w-[280px] truncate text-left text-ink-2"}`}>
                    {typeof v === "number" ? formatValue(v, c.format, currency) : String(v ?? "")}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
