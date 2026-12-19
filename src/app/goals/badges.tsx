import { fmtDate } from "@/lib/format";

export const PRIORITIES = ["high", "medium", "low"] as const;
const PRIO: Record<string, string> = { high: "bg-destructive/15 text-destructive", medium: "bg-warning/15 text-warning", low: "bg-slate-500/20 text-slate-300" };
const pill = "rounded px-1.5 py-0.5 text-[11px] font-medium";

// a label that never varies is noise: only show it when the priorities differ (`show`), and never for the default "medium"
export const PrioBadge = ({ p, show = true }: { p: string | null; show?: boolean }) => { const k = p && PRIO[p] ? p : "medium"; return !show || k === "medium" ? null : <span className={`${pill} ${PRIO[k]}`}>{k[0].toUpperCase() + k.slice(1)}</span>; };
export const prioRank = (p: string | null) => { const i = PRIORITIES.indexOf((p ?? "medium") as never); return i < 0 ? 1 : i; };

/** `today` and `due` are yyyy-mm-dd, so string comparison orders them. Finished cards show a plain date, never "overdue". */
export function DueBadge({ due, today, finished }: { due: string | null; today: string; finished: boolean }) {
  if (!due) return null;
  const days = Math.round((Date.parse(due) - Date.parse(today)) / 86400000);
  const [cls, text] = finished ? ["bg-muted text-muted-foreground", fmtDate(due)]
    : days < 0 ? ["bg-destructive/15 text-destructive", `Overdue ${-days}d`]
    : days === 0 ? ["bg-warning/15 text-warning", "Due today"]
    : days <= 3 ? ["bg-warning/15 text-warning", `Due in ${days}d`]
    : ["bg-muted text-muted-foreground", `Due ${fmtDate(due)}`];
  return <span className={`${pill} ${cls}`}>{text}</span>;
}
