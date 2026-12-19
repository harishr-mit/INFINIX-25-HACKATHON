import { createClient } from "@/lib/supabase/server";
import { loadActivity } from "@/lib/analytics/load";
import { dayKey } from "@/lib/analytics/streak";

// accent ramp: faint tile -> brand violet -> cyan at the top
const SHADES = ["oklch(1 0 0 / 0.06)", "oklch(0.66 0.2 285 / 0.35)", "oklch(0.66 0.2 285 / 0.65)", "oklch(0.66 0.2 285)", "oklch(0.83 0.13 205)"];
const level = (n: number) => (n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : n < 7 ? 3 : 4);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** GitHub-style year grid: one cell per day, shade = number of practice actions (submissions, logged solves, quizzes, completed interviews). */
export async function ActivityHeatmap() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { activityDates } = await loadActivity(sb, user!.id);
  const counts = new Map<string, number>();
  for (const d of activityDates) counts.set(dayKey(d), (counts.get(dayKey(d)) ?? 0) + 1);

  const today = new Date(); today.setHours(12, 0, 0, 0);
  const start = new Date(today); start.setDate(start.getDate() - 364); start.setDate(start.getDate() - start.getDay()); // back to Sunday
  const days: (Date | null)[] = [];
  for (const d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) days.push(new Date(d));
  while (days.length % 7) days.push(null);
  const weeks = days.length / 7;
  const yearAgo = dayKey(new Date(today.getFullYear() - 1, today.getMonth(), today.getDate() + 1));
  const total = [...counts].filter(([k]) => k >= yearAgo).reduce((s, [, n]) => s + n, 0);

  const monthOf = Array.from({ length: weeks }, (_, w) => days[w * 7]!.getMonth());
  const labels = monthOf.map((m, w) => (w > 0 && m === monthOf[w - 1]) || w > weeks - 3 ? "" : MONTHS[m]);

  return (
    <section className="glass fade-up p-5">
      <h2 className="font-medium">{total} practice actions in the last year</h2>
      {/* weeks share the card width (min 9px each, then it scrolls) so the grid never leaves a dead strip on the right */}
      <div className="mt-4 overflow-x-auto pb-1">
        <div className="flex min-w-[40rem] gap-2">
          <div className="grid grid-rows-[13px_repeat(7,1fr)] gap-[3px] text-[10px] text-muted-foreground">
            {["", "", "Mon", "", "Wed", "", "Fri", ""].map((l, i) => <span key={i} className="flex items-center">{l}</span>)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="mb-[3px] grid h-[13px] gap-[3px] text-[10px] text-muted-foreground" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(9px, 1fr))` }}>
              {labels.map((l, i) => <span key={i} className="overflow-visible whitespace-nowrap">{l}</span>)}
            </div>
            <div className="grid grid-flow-col grid-rows-7 gap-[3px]" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(9px, 1fr))` }}>
              {days.map((d, i) => {
                if (!d) return <span key={i} />;
                const k = dayKey(d), n = counts.get(k) ?? 0;
                return <span key={i} title={`${n} on ${d.toDateString()}`} className="aspect-square w-full rounded-[3px]" style={{ background: SHADES[level(n)] }} />;
              })}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-1 text-[11px] text-muted-foreground">
        Less {SHADES.map((c) => <span key={c} className="size-[11px] rounded-[3px]" style={{ background: c }} />)} More
      </div>
    </section>
  );
}
