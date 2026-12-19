"use client";
import { CartesianGrid, Legend, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const INK = "oklch(0.74 0.02 275)", GRID = "oklch(1 0 0 / 0.08)";
const tip = { contentStyle: { background: "oklch(0.2 0.022 275)", border: "1px solid oklch(1 0 0 / 0.14)", borderRadius: 10, fontSize: 12 }, labelStyle: { color: "oklch(0.97 0.006 275)" }, itemStyle: { color: "oklch(0.97 0.006 275)" } };
const A = "var(--chart-1)", B = "var(--chart-2)";

export function TopicRadar({ data, a, b }: { data: { label: string; a: number; b: number }[]; a: string; b: string }) {
  return (
    <ResponsiveContainer width="100%" height={340}>
      <RadarChart data={data} outerRadius="70%">
        <PolarGrid stroke={GRID} /><PolarAngleAxis dataKey="label" tick={{ fill: INK, fontSize: 11 }} /><PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 12, color: INK }} />
        <Radar dataKey="a" name={a} stroke={A} fill={A} fillOpacity={0.25} strokeWidth={2.5} />
        <Radar dataKey="b" name={b} stroke={B} fill={B} fillOpacity={0.25} strokeWidth={2.5} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

/** points: ts in epoch seconds; a/b are rating at that contest (null elsewhere, joined with connectNulls). */
export function RatingOverlay({ data, a, b }: { data: { ts: number; a: number | null; b: number | null }[]; a: string; b: string }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="ts" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={(t) => new Date(t * 1000).toLocaleDateString("en", { month: "short", year: "2-digit" })} stroke={GRID} tick={{ fill: INK, fontSize: 11 }} tickLine={false} />
        <YAxis domain={["auto", "auto"]} stroke={GRID} tick={{ fill: INK, fontSize: 11 }} tickLine={false} width={40} />
        <Tooltip {...tip} labelFormatter={(t) => new Date(Number(t) * 1000).toLocaleDateString("en", { dateStyle: "medium" })} /><Legend wrapperStyle={{ fontSize: 12, color: INK }} />
        <Line dataKey="a" name={a} stroke={A} strokeWidth={2.5} dot={false} connectNulls />
        <Line dataKey="b" name={b} stroke={B} strokeWidth={2.5} dot={false} connectNulls />
      </LineChart>
    </ResponsiveContainer>
  );
}
