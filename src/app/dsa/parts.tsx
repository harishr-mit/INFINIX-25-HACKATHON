import type { ReactNode } from "react";

export const DIFF_COLOR = { easy: "var(--success)", medium: "var(--warning)", hard: "var(--destructive)" } as const;
export const DIFF_CLS = { easy: "bg-success/15 text-success", medium: "bg-warning/15 text-warning", hard: "bg-destructive/15 text-destructive" } as const;

/** Pure-SVG donut. slices with 0 value are skipped; centre = children. */
export function Donut({ slices, size = 130, stroke = 14, children }: { slices: { label: string; value: number; color: string }[]; size?: number; stroke?: number; children?: ReactNode }) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  let off = 0;
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={slices.map((s) => `${s.label} ${s.value}`).join(", ")}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="oklch(1 0 0 / 0.08)" strokeWidth={stroke} />
        {total > 0 && slices.filter((s) => s.value > 0).map((s) => {
          const len = (s.value / total) * c, el = <circle key={s.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={stroke} strokeDasharray={`${Math.max(len - 3, 0.5)} ${c}`} strokeDashoffset={-off} strokeLinecap="round" />;
          off += len; return el;
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/** Horizontal labelled bar (CSS). value/max drive the width. */
export function BarRow({ label, value, max, right, color = "var(--chart-1)" }: { label: ReactNode; value: number; max: number; right?: ReactNode; color?: string }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs"><span className="truncate">{label}</span><span className="shrink-0 tabular-nums text-muted-foreground">{right ?? value}</span></div>
      <div className="h-2 overflow-hidden rounded-full bg-white/8"><div className="h-full rounded-full" style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%`, background: color }} /></div>
    </div>
  );
}

export function Legend({ items }: { items: { label: string; value: number; color: string }[] }) {
  return <ul className="space-y-1.5 text-sm">{items.map((i) => <li key={i.label} className="flex items-center gap-2"><i className="size-2.5 rounded-full" style={{ background: i.color }} /><span className="capitalize">{i.label}</span><span className="ml-auto tabular-nums text-muted-foreground">{i.value}</span></li>)}</ul>;
}

/** last `days` day buckets (oldest first) from ISO timestamps */
export function dailyCounts(stamps: string[], days = 30) {
  const out = new Array(days).fill(0), today = new Date(); today.setHours(0, 0, 0, 0);
  for (const s of stamps) { const d = new Date(s); d.setHours(0, 0, 0, 0); const k = days - 1 - Math.round((+today - +d) / 864e5); if (k >= 0 && k < days) out[k]++; }
  return out as number[];
}

/** 45 -> "45 s", 300 -> "5 min" */
export const fmtDur = (s: number) => (s < 90 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`);
/** "18 Dec" for chart axes */
export const shortDay = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
