"use client";

import { formatValue } from "@/lib/format";
import type { Currency, TableSpec } from "@/lib/types";

interface ResultTableProps {
  table: TableSpec;
  currency: Currency;
}

export default function ResultTable({ table, currency }: ResultTableProps) {
  return (
    <div className="thin-scroll max-h-[300px] overflow-auto">
      <table className="w-full border-collapse text-[12px]">
        <thead className="sticky top-0 z-10 bg-card/95 backdrop-blur">
          <tr>
            {table.columns.map((c) => (
              <th
                key={c.key}
                className={`whitespace-nowrap border-b border-line pb-2 pt-1 text-[9.5px] font-medium uppercase tracking-[0.1em] text-faint ${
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
            <tr key={i} className="border-b border-line/70 last:border-b-0 hover:bg-paper-2/40">
              {table.columns.map((c) => {
                const v = row[c.key];
                const isNum = c.format !== "text";
                return (
                  <td key={c.key} className={`whitespace-nowrap py-2 ${isNum ? "mono text-right text-ink" : "max-w-[240px] truncate pr-4 text-left text-ink-2"}`}>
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
