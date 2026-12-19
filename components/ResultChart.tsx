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
    <div className="rounded-xl border border-line-2 bg-paper-2 px-3 py-2 shadow-float">
      <div className="max-w-[220px] truncate text-[11px] text-muted">{item.payload?.label}</div>
      <div className="mono mt-0.5 text-[14px] font-semibold text-green">{formatValue(raw, format, currency)}</div>
    </div>
  );
}

function truncate(label: string, max = 26): string {
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
}

export default function ResultChart({ chart, currency }: ResultChartProps) {
  const horizontal = chart.type === "bar" && chart.data.some((d) => d.label.length > 11);
  const data = chart.data;
  const gradId = "psBarGrad";

  if (chart.type === "line") {
    return (
      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 14, right: 16, bottom: 4, left: 4 }}>
            <CartesianGrid stroke="#1d232d" strokeDasharray="3 4" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 10.5, fill: "#5b6373" }} tickLine={false} axisLine={{ stroke: "#2a323f" }} minTickGap={24} />
            <YAxis tickFormatter={(v: number) => formatAxis(v, chart.format, currency)} tick={{ fontSize: 10.5, fill: "#5b6373" }} tickLine={false} axisLine={false} width={62} />
            <Tooltip content={<ChartTooltip format={chart.format} currency={currency} />} cursor={{ stroke: "#3a4a22", strokeWidth: 1.5 }} />
            <Line type="monotone" dataKey="value" stroke="#3ef0a8" strokeWidth={2.4} dot={{ r: 3, fill: "#3ef0a8", strokeWidth: 0 }} activeDot={{ r: 5, fill: "#c8f560" }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (horizontal) {
    const height = Math.max(190, data.length * 32 + 30);
    return (
      <div className="w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 2, right: 24, bottom: 2, left: 4 }} barCategoryGap={5}>
            <CartesianGrid stroke="#1d232d" strokeDasharray="3 4" horizontal={false} />
            <XAxis type="number" tickFormatter={(v: number) => formatAxis(v, chart.format, currency)} tick={{ fontSize: 10.5, fill: "#5b6373" }} tickLine={false} axisLine={{ stroke: "#2a323f" }} />
            <YAxis type="category" dataKey="label" width={158} tickFormatter={(v: string) => truncate(v, 23)} tick={{ fontSize: 11, fill: "#c9ced8" }} tickLine={false} axisLine={false} />
            <Tooltip content={<ChartTooltip format={chart.format} currency={currency} />} cursor={{ fill: "rgba(200,245,96,0.05)" }} />
            <Bar dataKey="value" radius={[0, 5, 5, 0]} maxBarSize={20}>
              {data.map((_, i) => (
                <Cell key={i} fill={i === 0 ? "#c8f560" : i < 3 ? "#7fe6a9" : "#2b7a62"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  const angled = data.some((d) => d.label.length > 8);
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 16, right: 12, bottom: 4, left: 4 }} barCategoryGap={12}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#c8f560" />
              <stop offset="100%" stopColor="#1f9c74" />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#1d232d" strokeDasharray="3 4" vertical={false} />
          <XAxis
            dataKey="label"
            tickFormatter={(v: string) => truncate(v, 14)}
            tick={{ fontSize: 10.5, fill: "#8b93a3" }}
            tickLine={false}
            axisLine={{ stroke: "#2a323f" }}
            interval={0}
            angle={angled ? -18 : 0}
            textAnchor={angled ? "end" : "middle"}
            height={angled ? 52 : 28}
          />
          <YAxis tickFormatter={(v: number) => formatAxis(v, chart.format, currency)} tick={{ fontSize: 10.5, fill: "#5b6373" }} tickLine={false} axisLine={false} width={58} />
          <Tooltip content={<ChartTooltip format={chart.format} currency={currency} />} cursor={{ fill: "rgba(200,245,96,0.05)" }} />
          <Bar dataKey="value" radius={[5, 5, 0, 0]} maxBarSize={46}>
            {data.map((_, i) => (
              <Cell key={i} fill={i === 0 ? `url(#${gradId})` : "#1f7a5e"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
