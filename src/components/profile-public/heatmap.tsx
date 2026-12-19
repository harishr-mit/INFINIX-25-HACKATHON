import type { DayAll } from "@/lib/analytics/unified";

const SHADES = ["oklch(1 0 0 / 0.06)", "oklch(0.66 0.2 285 / 0.35)", "oklch(0.66 0.2 285 / 0.65)", "oklch(0.66 0.2 285)", "oklch(0.83 0.13 205)"];
const level = (n: number) => (n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : n < 7 ? 3 : 4);

/** Combined-activity year grid (columns = weeks) from the unified calendar. Pure server render. */
export function PublicHeatmap({ days }: { days: DayAll[] }) {
  const first = days.length ? new Date(days[0].date + "T00:00:00Z").getUTCDay() : 0;
  const cells = [...Array<null>(first).fill(null), ...days];
  return (
    <div className="overflow-x-auto pb-1">
      <div className="grid min-w-[40rem] grid-flow-col grid-rows-7 gap-[3px]">
        {cells.map((d, i) => d
          ? <div key={d.date} title={`${d.date}: ${d.total} activities`} className="aspect-square min-h-[9px] rounded-[2px]" style={{ background: SHADES[level(d.total)] }} />
          : <div key={i} />)}
      </div>
    </div>
  );
}
