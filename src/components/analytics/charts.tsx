"use client";
// Client chart primitives for /analytics. Palette = --chart-1..6 tokens; dark tooltips match src/components/charts.tsx.
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export const PALETTE = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-6)"];
const INK = "oklch(0.74 0.02 275)", GRID = "oklch(1 0 0 / 0.08)", SURFACE = "oklch(0.2 0.022 275)";
const axis = { stroke: GRID, tick: { fill: INK, fontSize: 11 }, tickLine: false } as const;
const tip = { contentStyle: { background: SURFACE, border: "1px solid oklch(1 0 0 / 0.14)", borderRadius: 10, fontSize: 12, boxShadow: "0 8px 30px oklch(0 0 0 / 0.5)" }, labelStyle: { color: "oklch(0.97 0.006 275)" }, itemStyle: { color: "oklch(0.97 0.006 275)" }, cursor: { fill: "oklch(1 0 0 / 0.05)" } };

type Row = Record<string, string | number | null | undefined>;

/** Line/area over x labels. bands = coloured y-ranges (e.g. Codeforces rank colours). Row.label (optional) is shown as the tooltip heading. */
export function LineC({ data, x = "x", y = "y", name, color = PALETTE[0], domain, ticks, bands, height = 240, area = true }: {
  data: Row[]; x?: string; y?: string; name: string; color?: string; domain?: [number | "auto", number | "auto"]; ticks?: number[]; bands?: { from: number; to: number; color: string; label?: string }[]; height?: number; area?: boolean;
}) {
  const id = `lc${name.replace(/\W/g, "")}`;
  const Chart = area ? AreaChart : LineChart;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <Chart data={data} margin={{ left: -12, right: 10, top: 8 }}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.3} /><stop offset="100%" stopColor={color} stopOpacity={0} /></linearGradient></defs>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey={x} {...axis} minTickGap={28} /><YAxis domain={domain ?? ["auto", "auto"]} ticks={ticks} allowDecimals={false} {...axis} axisLine={false} />
        {bands?.map((b) => <ReferenceArea key={b.from} y1={b.from} y2={b.to} fill={b.color} fillOpacity={0.1} stroke="none" ifOverflow="hidden" />)}
        <Tooltip {...tip} labelFormatter={(l, p) => String((p?.[0]?.payload as Row | undefined)?.label ?? l)} />
        {area
          ? <Area dataKey={y} name={name} type="monotone" stroke={color} strokeWidth={2.5} fill={`url(#${id})`} dot={data.length < 40 ? { r: 3, fill: color, stroke: SURFACE, strokeWidth: 2 } : false} activeDot={{ r: 5 }} />
          : <Line dataKey={y} name={name} type="monotone" stroke={color} strokeWidth={2.5} dot={data.length < 40 ? { r: 3, fill: color, stroke: SURFACE, strokeWidth: 2 } : false} activeDot={{ r: 5 }} />}
      </Chart>
    </ResponsiveContainer>
  );
}

/** Columns. One or more series (stacked optional). Row.color (optional) tints a single-series bar per datum. */
export function ColsC({ data, x = "x", series, stacked, height = 220, domain, unit }: {
  data: Row[]; x?: string; series: { key: string; name: string; color?: string }[]; stacked?: boolean; height?: number; domain?: [number, number]; unit?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ left: -16, right: 4, top: 6 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey={x} {...axis} interval="preserveStartEnd" minTickGap={6} /><YAxis allowDecimals={false} domain={domain} unit={unit} {...axis} axisLine={false} />
        <Tooltip {...tip} />{series.length > 1 && <Legend wrapperStyle={{ fontSize: 12, color: INK }} />}
        {series.map((s, i) => (
          <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color ?? PALETTE[i % 6]} stackId={stacked ? "s" : undefined} radius={stacked && i < series.length - 1 ? 0 : [5, 5, 0, 0]}>
            {series.length === 1 && data.map((d, j) => <Cell key={j} fill={(d.color as string) ?? s.color ?? PALETTE[0]} />)}
          </Bar>
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Donut + legend. slice.color optional (defaults to the palette in order). */
export function DonutC({ data, height = 220 }: { data: { name: string; value: number; color?: string }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="86%" paddingAngle={3} cornerRadius={5} stroke="none">
          {data.map((d, i) => <Cell key={i} fill={d.color ?? PALETTE[i % 6]} />)}
        </Pie>
        <Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 12, color: INK }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function RadarC({ data, max = 100, name = "Score", height = 260 }: { data: { label: string; value: number }[]; max?: number; name?: string; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data} outerRadius="70%">
        <PolarGrid stroke={GRID} /><PolarAngleAxis dataKey="label" tick={{ fill: INK, fontSize: 11 }} />
        <PolarRadiusAxis domain={[0, max]} tick={false} axisLine={false} />
        <Tooltip {...tip} />
        <Radar dataKey="value" name={name} stroke={PALETTE[0]} fill={PALETTE[0]} fillOpacity={0.3} strokeWidth={2.5} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
