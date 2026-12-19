"use client";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type RatingPoint = { ts: number; lc?: number; cf?: number };
const GRID = "oklch(1 0 0 / 0.08)", AX = { fill: "oklch(0.7 0.02 275)", fontSize: 11 };

/** Dual-axis rating history: LeetCode left, Codeforces right. */
export function RatingChart({ data, hasLc, hasCf }: { data: RatingPoint[]; hasLc: boolean; hasCf: boolean }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ left: -10, right: 0, top: 8 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="ts" type="number" scale="time" domain={["dataMin", "dataMax"]} tick={AX} tickLine={false} axisLine={false} tickFormatter={(t) => new Date(t).toLocaleDateString("en-IN", { month: "short", year: "2-digit" })} />
        <YAxis yAxisId="lc" domain={["auto", "auto"]} tick={AX} tickLine={false} axisLine={false} hide={!hasLc} />
        <YAxis yAxisId="cf" orientation="right" domain={["auto", "auto"]} tick={AX} tickLine={false} axisLine={false} hide={!hasCf} />
        <Tooltip contentStyle={{ background: "oklch(0.2 0.02 275)", border: "1px solid oklch(1 0 0 / 0.14)", borderRadius: 10, fontSize: 12 }} labelFormatter={(t) => new Date(Number(t)).toLocaleDateString("en-IN", { dateStyle: "medium" })} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {hasLc && <Line yAxisId="lc" name="LeetCode" dataKey="lc" stroke="oklch(0.8 0.16 75)" strokeWidth={2} dot={false} connectNulls />}
        {hasCf && <Line yAxisId="cf" name="Codeforces" dataKey="cf" stroke="oklch(0.7 0.15 245)" strokeWidth={2} dot={false} connectNulls />}
      </LineChart>
    </ResponsiveContainer>
  );
}

const BAR = "oklch(0.74 0.17 285)";
export function MonthlyChart({ data }: { data: { m: string; n: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} margin={{ left: -20, right: 0, top: 8 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="m" tick={AX} tickLine={false} axisLine={false} />
        <YAxis allowDecimals={false} tick={AX} tickLine={false} axisLine={false} />
        <Tooltip cursor={{ fill: "oklch(1 0 0 / 0.05)" }} contentStyle={{ background: "oklch(0.2 0.02 275)", border: "1px solid oklch(1 0 0 / 0.14)", borderRadius: 10, fontSize: 12 }} />
        <Bar dataKey="n" name="Contests" fill={BAR} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
