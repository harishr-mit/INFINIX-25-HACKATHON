import { ArrowUpRight, Check, Clock } from "lucide-react";
import Link from "next/link";
import type { Rec } from "@/lib/recommend";

const DIFF = { easy: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30", medium: "bg-amber-500/15 text-amber-400 border-amber-500/30", hard: "bg-rose-500/15 text-rose-400 border-rose-500/30" };

export const DiffPill = ({ d }: { d: keyof typeof DIFF }) => <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${DIFF[d]}`}>{d}</span>;
export const PatternChip = ({ children }: { children: React.ReactNode }) => <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] text-primary">{children}</span>;

/** Opens built-in problems in-app and LeetCode problems in a new tab. */
export function OpenLink({ r }: { r: Pick<Rec, "source" | "href" | "title"> }) {
  const cls = "inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline";
  return r.source === "builtin"
    ? <Link href={r.href} className={cls} aria-label={`Open ${r.title}`}>Solve here <ArrowUpRight className="size-3.5" /></Link>
    : <a href={r.href} target="_blank" rel="noreferrer" className={cls} aria-label={`Open ${r.title} on LeetCode`}>LeetCode <ArrowUpRight className="size-3.5" /></a>;
}

export function RecRow({ r, n }: { r: Rec; n: number }) {
  return (
    <li className="glass lift flex items-start gap-3 p-3.5">
      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-semibold text-primary tabular-nums">{n}</span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{r.title}</span><DiffPill d={r.difficulty} />{r.source === "leetcode" && <PatternChip>{r.pattern}</PatternChip>}{r.source === "builtin" && <PatternChip>PlacePrep</PatternChip>}</div>
        <p className="text-xs text-muted-foreground">{r.why}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1"><OpenLink r={r} /><span className="flex items-center gap-1 text-[11px] text-muted-foreground"><Clock className="size-3" />~{r.minutes} min</span></div>
    </li>
  );
}

export const StatusIcon = ({ s }: { s: "done" | "next" | "later" }) =>
  s === "done" ? <span className="grid size-5 place-items-center rounded-full bg-emerald-500/20 text-emerald-400"><Check className="size-3" /></span>
    : <span className={`size-5 rounded-full border-2 ${s === "next" ? "border-primary bg-primary/20" : "border-muted-foreground/30"}`} />;
