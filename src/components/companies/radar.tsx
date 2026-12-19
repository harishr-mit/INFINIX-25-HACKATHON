"use client";
import { Legend, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";

export function GapRadar({ data, color }: { data: { topic: string; focus: number; you: number }[]; color: string }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <RadarChart data={data} outerRadius="68%">
        <PolarGrid stroke="oklch(1 0 0 / 0.08)" />
        <PolarAngleAxis dataKey="topic" tick={{ fill: "oklch(0.74 0.02 275)", fontSize: 11 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Tooltip contentStyle={{ background: "oklch(0.2 0.022 275)", border: "1px solid oklch(1 0 0 / 0.14)", borderRadius: 10, fontSize: 12 }} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        <Radar name="Company focus" dataKey="focus" stroke={color} fill={color} fillOpacity={0.2} strokeWidth={2} />
        <Radar name="You" dataKey="you" stroke="var(--chart-2)" fill="var(--chart-2)" fillOpacity={0.3} strokeWidth={2.5} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
