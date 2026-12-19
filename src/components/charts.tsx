"use client";
// Palette comes from the --chart-1..6 tokens in globals.css (violet, cyan, green, amber, pink, blue). Text/grid use neutral inks.
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export const CHART = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-6)"];
const BLUE = CHART[0], ORANGE = CHART[3], INK = "oklch(0.74 0.02 275)", GRID = "oklch(1 0 0 / 0.08)", SURFACE = "oklch(0.2 0.022 275)";
const axis = { stroke: GRID, tick: { fill: INK, fontSize: 11 }, tickLine: false } as const;
const tip = { contentStyle: { background: SURFACE, border: "1px solid oklch(1 0 0 / 0.14)", borderRadius: 10, fontSize: 12, boxShadow: "0 8px 30px oklch(0 0 0 / 0.5)" }, labelStyle: { color: "oklch(0.97 0.006 275)" }, itemStyle: { color: "oklch(0.97 0.006 275)" }, cursor: { fill: "oklch(1 0 0 / 0.05)" } };

export function SubmissionsChart({ data }: { data: { day: string; accepted: number; other: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ left: -20, right: 4 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="day" {...axis} interval={1} /><YAxis allowDecimals={false} {...axis} axisLine={false} />
        <Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 12, color: INK }} />
        <Bar dataKey="accepted" name="Accepted" stackId="s" fill={BLUE} />
        <Bar dataKey="other" name="Not accepted" stackId="s" fill={ORANGE} radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function HBars({ data, xKey, yKey, name, max = 100, labelWidth = 130 }: { data: Record<string, string | number>[]; xKey: string; yKey: string; name: string; max?: number; labelWidth?: number }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(160, data.length * 34 + 30)}>
      <BarChart data={data} layout="vertical" margin={{ left: 10, right: 16 }}>
        <CartesianGrid horizontal={false} stroke={GRID} />
        <XAxis type="number" domain={[0, max]} {...axis} axisLine={false} /><YAxis type="category" dataKey={xKey} width={labelWidth} {...axis} />
        <Tooltip {...tip} />
        <Bar dataKey={yKey} name={name} fill={BLUE} radius={[0, 8, 8, 0]} barSize={14} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Vertical bars, one or more series (stacked or side by side). Good for counts per category/month and histograms. */
export function Columns({ data, xKey, series, stacked, height = 200, integer = true }: { data: Record<string, string | number>[]; xKey: string; series: { key: string; name: string; color?: string }[]; stacked?: boolean; height?: number; integer?: boolean }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ left: -20, right: 4, top: 6 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey={xKey} {...axis} /><YAxis allowDecimals={!integer} {...axis} axisLine={false} />
        <Tooltip {...tip} />{series.length > 1 && <Legend wrapperStyle={{ fontSize: 12, color: INK }} />}
        {series.map((s, i) => <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color ?? CHART[i % 6]} stackId={stacked ? "s" : undefined} radius={stacked && i < series.length - 1 ? 0 : [6, 6, 0, 0]} />)}
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Donut with a legend underneath. data: [{ name, value }]. */
export function Donut({ data, height = 190 }: { data: { name: string; value: number }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="85%" paddingAngle={3} cornerRadius={5} stroke="none">
          {data.map((_, i) => <Cell key={i} fill={CHART[i % 6]} />)}
        </Pie>
        <Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 12, color: INK }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

/** Smooth area+line over time with a fixed y domain (e.g. [0, 5] or [0, 100]). One point per x label. */
export function Trend({ data, yKey, name, domain, color = CHART[0], height = 200 }: { data: Record<string, string | number>[]; yKey: string; name: string; domain: [number, number]; color?: string; height?: number }) {
  const id = `g${yKey}${color.replace(/\W/g, "")}`;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.35} /><stop offset="100%" stopColor={color} stopOpacity={0} /></linearGradient></defs>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="day" {...axis} /><YAxis domain={domain} allowDecimals={false} {...axis} axisLine={false} />
        <Tooltip {...tip} />
        <Area dataKey={yKey} name={name} type="monotone" stroke={color} strokeWidth={2.5} fill={`url(#${id})`} dot={{ r: 3.5, fill: color, stroke: SURFACE, strokeWidth: 2 }} activeDot={{ r: 5 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function TrendLine({ data: raw, yKey, name, color = "blue", domain }: { data: Record<string, string | number>[]; yKey: string; name: string; color?: "blue" | "orange"; domain: [number, number] }) {
  // several attempts on one day would repeat the same x label: plot one point per day (the day's average)
  const byDay = new Map<string, number[]>();
  for (const r of raw) byDay.set(String(r.day), [...(byDay.get(String(r.day)) ?? []), Number(r[yKey])]);
  const data = [...byDay].map(([day, v]) => ({ day, [yKey]: Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 }));
  const ticks = domain[1] <= 5 ? [0, 1, 2, 3, 4, 5] : [0, 25, 50, 75, 100];
  const c = color === "blue" ? BLUE : ORANGE;
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="day" {...axis} /><YAxis domain={domain} ticks={ticks} {...axis} axisLine={false} />
        <Tooltip {...tip} />
        <Line dataKey={yKey} name={name} type="monotone" stroke={c} strokeWidth={2.5} dot={{ r: 4, fill: c, stroke: SURFACE, strokeWidth: 2 }} activeDot={{ r: 6 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function RubricRadar({ data }: { data: { label: string; value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={230}>
      <RadarChart data={data} outerRadius="70%">
        <PolarGrid stroke={GRID} /><PolarAngleAxis dataKey="label" tick={{ fill: INK, fontSize: 11 }} />
        <PolarRadiusAxis domain={[0, 5]} tickCount={6} tick={false} axisLine={false} />
        <Tooltip {...tip} />
        <Radar dataKey="value" name="Average (1-5)" stroke={BLUE} fill={BLUE} fillOpacity={0.3} strokeWidth={2.5} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
