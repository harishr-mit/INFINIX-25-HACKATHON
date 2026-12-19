// Server-safe building blocks for /analytics (no hooks): panels with caption + empty state, bar lists, calendar heatmap, tab bar.
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Plug } from "lucide-react";
import type { ReactNode } from "react";
import { BentoCard, EmptyState } from "@/components/kit";

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
export const dowOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
export const fmtDate = (ts: number) => new Date(ts * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit" });
/** Rounded y axis for rating charts: domain snaps to multiples of `step`, ticks every step (doubled until at most 7). Pass `extra` to force values into range. */
export function niceAxis(values: number[], step = 200, extra: number[] = []) {
  const all = [...values, ...extra], lo = Math.floor(Math.min(...all) / step) * step;
  let hi = Math.ceil(Math.max(...all) / step) * step; if (hi === lo) hi += step;
  let st = step; while ((hi - lo) / st > 7) st += step;
  hi = lo + Math.ceil((hi - lo) / st) * st;
  return { domain: [lo, hi] as [number, number], ticks: Array.from({ length: (hi - lo) / st + 1 }, (_, i) => lo + i * st) };
}
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Bento tile: title, chart/content, one-line computed "so what" caption. `empty` = source name → shows a Connect CTA instead of children. */
export function Panel({ span = 6, title, icon, caption, empty, hint, action, children, className }: {
  span?: 3 | 4 | 5 | 6 | 7 | 8 | 12; title: string; icon?: LucideIcon; caption?: ReactNode; empty?: string; hint?: string; action?: ReactNode; children?: ReactNode; className?: string;
}) {
  return (
    <BentoCard span={span} title={title} icon={icon} action={action} className={className}>
      {empty
        ? <EmptyState icon={Plug} title={`Connect ${empty}`} hint={hint ?? `Link your ${empty} handle to unlock this chart.`} action={<Link href="/onboarding" className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/80">Connect {empty}</Link>} />
        : <>{children}{caption && <p className="mt-3 border-t border-white/8 pt-2.5 text-xs text-muted-foreground">{caption}</p>}</>}
    </BentoCard>
  );
}

/** "Nothing to chart yet" variant for a connected source with no rows. */
export const NoData = ({ text = "No data yet" }: { text?: string }) => <div className="grid h-32 place-items-center rounded-xl border border-dashed border-white/12 text-sm text-muted-foreground">{text}</div>;

/** Horizontal bars as CSS (no client JS). value is scaled to `max` (default: the largest value). */
export function BarList({ items, max, color = "var(--chart-1)", unit = "" }: { items: { label: string; value: number; sub?: string; color?: string }[]; max?: number; color?: string; unit?: string }) {
  if (!items.length) return <NoData />;
  const m = max ?? Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className="space-y-2">
      {items.map((i) => (
        <li key={i.label} className="grid grid-cols-[8.5rem_1fr_auto] items-center gap-2 text-xs">
          <span className="truncate text-muted-foreground" title={i.label}>{i.label}</span>
          <span className="h-2 overflow-hidden rounded-full bg-white/8"><span className="block h-full rounded-full" style={{ width: `${Math.max(2, Math.min(100, (i.value / m) * 100))}%`, background: i.color ?? color }} /></span>
          <span className="w-16 text-right tabular-nums">{i.value}{unit}{i.sub && <span className="ml-1 text-muted-foreground">{i.sub}</span>}</span>
        </li>
      ))}
    </ul>
  );
}

const SHADES = ["oklch(1 0 0 / 0.06)", "oklch(0.66 0.2 285 / 0.35)", "oklch(0.66 0.2 285 / 0.65)", "oklch(0.66 0.2 285)", "oklch(0.83 0.13 205)"];

/** GitHub-style 53-week grid from {date,count}[]. Shade is relative to the busiest days so light and heavy users both read well. */
export function CalHeat({ days, unit = "activity" }: { days: { date: string; count: number }[]; unit?: string }) {
  const counts = new Map(days.map((d) => [d.date, d.count]));
  const vals = days.map((d) => d.count).filter((n) => n > 0).sort((a, b) => a - b);
  const q = (p: number) => vals[Math.min(vals.length - 1, Math.floor(vals.length * p))] ?? 1;
  const cut = [q(0.25), q(0.5), q(0.8)];
  const lvl = (n: number) => (n <= 0 ? 0 : n <= cut[0] ? 1 : n <= cut[1] ? 2 : n <= cut[2] ? 3 : 4);
  const today = new Date(); today.setUTCHours(12, 0, 0, 0);
  const start = new Date(today); start.setUTCDate(start.getUTCDate() - 364 - start.getUTCDay());
  const cells: (string | null)[] = [];
  for (const d = new Date(start); d <= today; d.setUTCDate(d.getUTCDate() + 1)) cells.push(d.toISOString().slice(0, 10));
  while (cells.length % 7) cells.push(null);
  const weeks = cells.length / 7;
  const mo = (w: number) => +cells[w * 7]!.slice(5, 7) - 1;
  const labels = Array.from({ length: weeks }, (_, w) => (w > 0 && mo(w) === mo(w - 1)) || w > weeks - 3 ? "" : MONTHS[mo(w)]);
  return (
    <div className="overflow-x-auto pb-1">
      <div className="min-w-[36rem]">
        <div className="mb-[3px] grid h-[13px] gap-[3px] text-[10px] text-muted-foreground" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(8px, 1fr))` }}>{labels.map((l, i) => <span key={i} className="whitespace-nowrap">{l}</span>)}</div>
        <div className="grid grid-flow-col grid-rows-7 gap-[3px]" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(8px, 1fr))` }}>
          {cells.map((k, i) => k ? <span key={i} title={`${k}: ${counts.get(k) ?? 0} ${unit}`} className="aspect-square rounded-[3px]" style={{ background: SHADES[lvl(counts.get(k) ?? 0)] }} /> : <span key={i} />)}
        </div>
        <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-muted-foreground">Less{SHADES.map((s) => <span key={s} className="size-2.5 rounded-[3px]" style={{ background: s }} />)}More</div>
      </div>
    </div>
  );
}

export const TABS = [
  ["overview", "Overview"], ["topics", "Topics"], ["leetcode", "LeetCode"], ["codeforces", "Codeforces"],
  ["github", "GitHub & projects"], ["practice", "Aptitude & interviews"], ["consistency", "Consistency"],
] as const;
export type TabKey = (typeof TABS)[number][0];

/** Sticky segmented tab bar; plain links so each tab is a server render. */
export function TabBar({ active }: { active: TabKey }) {
  return (
    <nav aria-label="Analytics sections" className="glass-strong sticky top-2 z-20 flex gap-1 overflow-x-auto p-1">
      {TABS.map(([k, label]) => (
        <Link key={k} href={`/analytics?tab=${k}`} scroll={false} aria-current={k === active ? "page" : undefined}
          className={`shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${k === active ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:bg-white/8 hover:text-foreground"}`}>{label}</Link>
      ))}
    </nav>
  );
}
