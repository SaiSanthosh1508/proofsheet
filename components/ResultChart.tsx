"use client";

import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatAxis, formatValue } from "@/lib/format";
import type { ChartSpec, Currency } from "@/lib/types";

interface ResultChartProps {
  chart: ChartSpec;
  currency: Currency;
}

interface TooltipPayloadItem {
  value?: number | string;
  payload?: { label?: string; value?: number };
}

function ChartTooltip({
  active,
  payload,
  format,
  currency,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  format: ChartSpec["format"];
  currency: Currency;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const raw = item.payload?.value ?? Number(item.value ?? 0);
  return (
    <div className="rounded-xl border border-line bg-card px-3 py-2 shadow-float">
      <div className="max-w-[220px] truncate text-[11.5px] text-muted">{item.payload?.label}</div>
      <div className="mono mt-0.5 text-[14px] font-semibold text-ink">{formatValue(raw, format, currency)}</div>
    </div>
  );
}

function truncate(label: string, max = 26): string {
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
}

export default function ResultChart({ chart, currency }: ResultChartProps) {
  const horizontal = chart.type === "bar" && chart.data.some((d) => d.label.length > 11);
  const data = chart.data;

  if (chart.type === "line") {
    return (
      <div className="h-[270px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 12, right: 18, bottom: 6, left: 6 }}>
            <CartesianGrid stroke="#E4DED1" strokeDasharray="3 4" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#736E61" }} tickLine={false} axisLine={{ stroke: "#D2CBB9" }} minTickGap={24} />
            <YAxis tickFormatter={(v: number) => formatAxis(v, chart.format, currency)} tick={{ fontSize: 11, fill: "#736E61" }} tickLine={false} axisLine={false} width={62} />
            <Tooltip content={<ChartTooltip format={chart.format} currency={currency} />} cursor={{ stroke: "#B9D9C8", strokeWidth: 1.5 }} />
            <Line type="monotone" dataKey="value" stroke="#0B6B45" strokeWidth={2.4} dot={{ r: 3, fill: "#0B6B45", strokeWidth: 0 }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (horizontal) {
    const height = Math.max(200, data.length * 34 + 36);
    return (
      <div className="w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 28, bottom: 4, left: 8 }} barCategoryGap={6}>
            <CartesianGrid stroke="#E4DED1" strokeDasharray="3 4" horizontal={false} />
            <XAxis type="number" tickFormatter={(v: number) => formatAxis(v, chart.format, currency)} tick={{ fontSize: 11, fill: "#736E61" }} tickLine={false} axisLine={{ stroke: "#D2CBB9" }} />
            <YAxis
              type="category"
              dataKey="label"
              width={168}
              tickFormatter={(v: string) => truncate(v, 24)}
              tick={{ fontSize: 11.5, fill: "#3C3931" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<ChartTooltip format={chart.format} currency={currency} />} cursor={{ fill: "rgba(11,107,69,0.06)" }} />
            <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={22}>
              {data.map((_, i) => (
                <Cell key={i} fill={i === 0 ? "#0B6B45" : i < 3 ? "#2F8F66" : "#9CC7B1"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="h-[270px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 16, bottom: 6, left: 6 }} barCategoryGap={10}>
          <CartesianGrid stroke="#E4DED1" strokeDasharray="3 4" vertical={false} />
          <XAxis dataKey="label" tickFormatter={(v: string) => truncate(v, 14)} tick={{ fontSize: 11, fill: "#736E61" }} tickLine={false} axisLine={{ stroke: "#D2CBB9" }} interval={0} angle={data.some((d) => d.label.length > 8) ? -18 : 0} textAnchor={data.some((d) => d.label.length > 8) ? "end" : "middle"} height={data.some((d) => d.label.length > 8) ? 52 : 30} />
          <YAxis tickFormatter={(v: number) => formatAxis(v, chart.format, currency)} tick={{ fontSize: 11, fill: "#736E61" }} tickLine={false} axisLine={false} width={62} />
          <Tooltip content={<ChartTooltip format={chart.format} currency={currency} />} cursor={{ fill: "rgba(11,107,69,0.06)" }} />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={44}>
            {data.map((_, i) => (
              <Cell key={i} fill={i === 0 ? "#0B6B45" : "#7FB89B"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
