"use client";
import { useMemo, useState } from "react";
import { platformColor, type Platform } from "@/components/kit";
import type { DayAll } from "@/lib/analytics/unified";

const SRC: { key: "leetcode" | "codeforces" | "github" | "builtin"; label: string }[] = [
  { key: "leetcode", label: "LeetCode" }, { key: "codeforces", label: "Codeforces" }, { key: "github", label: "GitHub" }, { key: "builtin", label: "PlacePrep" },
];
const LEVEL = ["oklch(1 0 0 / 0.06)", "oklch(0.55 0.15 285 / 0.45)", "oklch(0.6 0.18 285 / 0.7)", "oklch(0.68 0.19 270)", "oklch(0.8 0.14 215)"];
const fmt = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

/** Unified 365-day activity heatmap. Hover/focus a day to see the per-source split in the readout line. */
export function UnifiedHeatmap({ days }: { days: DayAll[] }) {
  const [sel, setSel] = useState<DayAll | null>(null);
  const { cols, level, months } = useMemo(() => {
    const max = Math.max(1, ...days.map((d) => d.total));
    const level = (n: number) => (n === 0 ? 0 : n <= max * 0.25 ? 1 : n <= max * 0.5 ? 2 : n <= max * 0.75 ? 3 : 4);
    const pad = days.length ? new Date(days[0].date + "T12:00:00").getDay() : 0;
    const cells: (DayAll | null)[] = [...Array(pad).fill(null), ...days];
    const cols = Array.from({ length: Math.ceil(cells.length / 7) }, (_, i) => cells.slice(i * 7, i * 7 + 7));
    const months = cols.map((c, i) => { const d = c.find(Boolean); const m = d ? d.date.slice(5, 7) : ""; const prev = i ? cols[i - 1].find(Boolean)?.date.slice(5, 7) : ""; return d && m !== prev ? new Date(d.date + "T12:00:00").toLocaleDateString("en", { month: "short" }) : ""; });
    return { cols, level, months };
  }, [days]);
  const shown = sel ?? days[days.length - 1] ?? null;
  return (
    <div>
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex min-w-full flex-col gap-1">
          <div className="flex gap-[3px] pl-0 text-[10px] text-muted-foreground">{months.map((m, i) => <span key={i} className="w-[13px] shrink-0 overflow-visible whitespace-nowrap">{m}</span>)}</div>
          <div className="flex gap-[3px]" onMouseLeave={() => setSel(null)}>
            {cols.map((c, i) => (
              <div key={i} className="flex flex-col gap-[3px]">
                {c.map((d, j) => d
                  ? <button key={j} type="button" aria-label={`${fmt(d.date)}: ${d.total} activities`} onMouseEnter={() => setSel(d)} onFocus={() => setSel(d)} onBlur={() => setSel(null)}
                      className="size-[13px] rounded-[3px] outline-none transition-transform hover:scale-125 focus-visible:ring-2 focus-visible:ring-primary" style={{ background: LEVEL[level(d.total)] }} />
                  : <span key={j} className="size-[13px]" />)}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex min-h-8 flex-wrap items-center gap-x-4 gap-y-1 text-xs" aria-live="polite">
        {shown && <>
          <span className="font-medium">{fmt(shown.date)}: {shown.total} {shown.total === 1 ? "activity" : "activities"}</span>
          {SRC.map((s) => <span key={s.key} className="inline-flex items-center gap-1.5 text-muted-foreground" style={shown[s.key] ? { color: platformColor(s.key as Platform) } : undefined}><span className="size-2 rounded-full" style={{ background: platformColor(s.key as Platform), opacity: shown[s.key] ? 1 : 0.3 }} />{s.label} {shown[s.key]}</span>)}
        </>}
        <span className="ml-auto inline-flex items-center gap-1 text-muted-foreground">Less {LEVEL.map((c, i) => <span key={i} className="size-[11px] rounded-[3px]" style={{ background: c }} />)} More</span>
      </div>
    </div>
  );
}
