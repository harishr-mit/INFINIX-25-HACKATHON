"use client";
// Dark-surface categorical slots from the validated default palette: blue, orange. Text/grid use neutral inks, never series colors.
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const BLUE = "#7184ff", ORANGE = "#f2b13d", INK = "#9c9c9c", GRID = "#2a2a2a", SURFACE = "#0a0a0a";
const axis = { stroke: GRID, tick: { fill: INK, fontSize: 11 }, tickLine: false } as const;
const tip = { contentStyle: { background: "#171717", border: `1px solid ${GRID}`, borderRadius: 8, fontSize: 12 }, labelStyle: { color: "#efefef" }, itemStyle: { color: "#efefef" }, cursor: { fill: "#ffffff10" } };

export function SubmissionsChart({ data }: { data: { day: string; accepted: number; other: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ left: -20, right: 4 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="day" {...axis} interval={1} /><YAxis allowDecimals={false} {...axis} axisLine={false} />
        <Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 12, color: INK }} />
        <Bar dataKey="accepted" name="Accepted" stackId="s" fill={BLUE} stroke={SURFACE} strokeWidth={2} />
        <Bar dataKey="other" name="Not accepted" stackId="s" fill={ORANGE} stroke={SURFACE} strokeWidth={2} radius={[4, 4, 0, 0]} />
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
        <Bar dataKey={yKey} name={name} fill={BLUE} radius={[0, 4, 4, 0]} barSize={14} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TrendLine({ data: raw, yKey, name, color = "blue", domain }: { data: Record<string, string | number>[]; yKey: string; name: string; color?: "blue" | "orange"; domain: [number, number] }) {
  // several attempts on one day would repeat the same x label: plot one point per day (the day's average)
  const byDay = new Map<string, number[]>();
  for (const r of raw) byDay.set(String(r.day), [...(byDay.get(String(r.day)) ?? []), Number(r[yKey])]);
  const data = [...byDay].map(([day, v]) => ({ day, [yKey]: Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 }));
  const ticks = domain[1] <= 5 ? [0, 1, 2, 3, 4, 5] : [0, 25, 50, 75, 100];
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="day" {...axis} /><YAxis domain={domain} ticks={ticks} {...axis} axisLine={false} />
        <Tooltip {...tip} />
        <Line dataKey={yKey} name={name} type="monotone" stroke={color === "blue" ? BLUE : ORANGE} strokeWidth={2} dot={{ r: 4, fill: color === "blue" ? BLUE : ORANGE, stroke: SURFACE, strokeWidth: 2 }} />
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
        <Radar dataKey="value" name="Average (1-5)" stroke={BLUE} fill={BLUE} fillOpacity={0.25} strokeWidth={2} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
