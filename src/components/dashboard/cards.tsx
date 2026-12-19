import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDown, ArrowRight, ArrowUp, Link2, Minus, Plus, Sparkles } from "lucide-react";
import { AnimatedNumber, PlatformBadge, Sparkline, platformColor, type Platform } from "@/components/kit";
import type { PlatformResult } from "@/lib/integrations";
import type { CodeforcesStats, GitHubStats, LeetCodeStats } from "@/lib/integrations";

export const RANK_COLOR: Record<string, string> = {
  newbie: "oklch(0.75 0.01 275)", pupil: "oklch(0.75 0.17 150)", specialist: "oklch(0.8 0.12 195)", expert: "oklch(0.7 0.16 250)",
  "candidate master": "oklch(0.72 0.2 315)", master: "oklch(0.8 0.16 70)", "international master": "oklch(0.8 0.16 70)", grandmaster: "oklch(0.68 0.22 25)", "international grandmaster": "oklch(0.68 0.22 25)", "legendary grandmaster": "oklch(0.68 0.22 25)",
};
const rankColor = (r: string | null) => RANK_COLOR[(r ?? "").toLowerCase()] ?? "oklch(0.75 0.01 275)";

function Source({ r }: { r: PlatformResult<unknown> }) {
  const live = r.source === "live";
  return <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground" title={`Fetched ${new Date(r.fetchedAt).toLocaleString("en-IN")}`}><span className={`size-1.5 rounded-full ${live ? "bg-success shadow-[0_0_6px] shadow-success" : "bg-warning"}`} />{live ? "live" : "cached"}</span>;
}
function Shell({ platform, href, right, children }: { platform: Platform; href: string; right?: ReactNode; children: ReactNode }) {
  return (
    <Link href={href} className="glass lift fade-up group block p-4 sm:col-span-3 lg:col-span-3">
      <div className="mb-3 flex items-center justify-between"><PlatformBadge platform={platform} />{right}</div>
      {children}
    </Link>
  );
}

export function ConnectCard({ platform, text }: { platform: Platform; text: string }) {
  return (
    <Link href="/onboarding" className="glass lift fade-up group grid content-between gap-3 border-dashed p-4 sm:col-span-3 lg:col-span-3">
      <div className="flex items-center justify-between"><PlatformBadge platform={platform} /><Plus className="size-4 text-muted-foreground" /></div>
      <p className="text-sm text-muted-foreground">{text}</p>
      <span className="inline-flex items-center gap-1 text-sm font-medium text-primary"><Link2 className="size-3.5" />Connect<ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" /></span>
    </Link>
  );
}

export function LeetCodeCard({ r }: { r: PlatformResult<LeetCodeStats> }) {
  const d = r.data;
  const bars = [["Easy", d.solved.easy, d.totals.easy, "var(--success)"], ["Med", d.solved.medium, d.totals.medium, "var(--warning)"], ["Hard", d.solved.hard, d.totals.hard, "var(--destructive)"]] as const;
  return (
    <Shell platform="leetcode" href="/analytics?tab=leetcode" right={<Source r={r} />}>
      <div className="flex items-end justify-between"><div className="text-3xl font-semibold"><AnimatedNumber value={d.solved.all} /><span className="ml-1 text-sm font-normal text-muted-foreground">solved</span></div>
        <div className="text-right text-xs text-muted-foreground">{d.contest?.rating ? <><div className="text-sm font-medium text-foreground">{Math.round(d.contest.rating)}</div>contest rating</> : "no contests yet"}</div></div>
      <div className="mt-3 space-y-1.5">{bars.map(([l, n, t, c]) => (
        <div key={l} className="flex items-center gap-2 text-xs"><span className="w-7 text-muted-foreground">{l}</span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${t ? Math.max(n ? 4 : 0, (100 * n) / t) : 0}%`, background: c }} /></div><span className="w-8 text-right tabular-nums">{n}</span></div>))}</div>
    </Shell>
  );
}

export function CodeforcesCard({ r }: { r: PlatformResult<CodeforcesStats> }) {
  const d = r.data, c = rankColor(d.rank);
  return (
    <Shell platform="codeforces" href="/analytics?tab=codeforces" right={<Source r={r} />}>
      <div className="flex items-end justify-between"><div className="text-3xl font-semibold" style={{ color: c }}><AnimatedNumber value={d.rating ?? 0} /></div>
        <div className="text-right text-xs"><div className="font-medium capitalize" style={{ color: c }}>{d.rank ?? "unrated"}</div><span className="text-muted-foreground">max {d.maxRating ?? "-"}</span></div></div>
      <div className="mt-3 flex items-end justify-between gap-2"><div className="text-xs text-muted-foreground"><span className="text-foreground">{d.contests}</span> contests<br /><span className="text-foreground">{d.solved}</span> solved</div>
        <span style={{ color: c }}><Sparkline data={d.ratingHistory.map((h) => h.newRating)} width={120} height={36} className="" /></span></div>
    </Shell>
  );
}

export function GitHubCard({ r, contributions }: { r: PlatformResult<GitHubStats>; contributions: number }) {
  const d = r.data;
  return (
    <Shell platform="github" href="/analytics?tab=github" right={<Source r={r} />}>
      <div className="flex items-end justify-between"><div className="text-3xl font-semibold"><AnimatedNumber value={contributions} /><span className="ml-1 text-sm font-normal text-muted-foreground">contribs</span></div>
        <div className="text-right text-xs text-muted-foreground"><span className="text-foreground">{d.stars}</span> stars<br /><span className="text-foreground">{d.repos.length}</span> repos</div></div>
      <div className="mt-3 flex flex-wrap gap-1.5">{d.languages.slice(0, 4).map((l) => <span key={l.language} className="rounded-full bg-white/8 px-2 py-0.5 text-[11px]">{l.language}</span>)}</div>
    </Shell>
  );
}

export function BuiltinCard({ quizzes, interviews, solved, projects }: { quizzes: number; interviews: number; solved: number; projects: number }) {
  const items = [["Solved", solved], ["Quizzes", quizzes], ["Interviews", interviews], ["Projects", projects]] as const;
  return (
    <Shell platform="builtin" href="/analytics?tab=overview" right={<span className="text-[11px] text-muted-foreground" style={{ color: platformColor("builtin") }}>built-in</span>}>
      <div className="grid grid-cols-2 gap-x-3 gap-y-2">{items.map(([l, n]) => <div key={l}><div className="text-2xl font-semibold"><AnimatedNumber value={n} /></div><div className="text-xs text-muted-foreground">{l}</div></div>)}</div>
    </Shell>
  );
}

export function CoachTeaser() {
  return (
    <Link href="/coach" className="glass lift fade-up group relative block overflow-hidden p-5 lg:col-span-5 sm:col-span-6">
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-primary/30 blur-3xl" />
      <div className="relative">
        <span className="grid size-10 place-items-center rounded-xl bg-brand-gradient"><Sparkles className="size-5" /></span>
        <h3 className="mt-3 text-lg font-semibold">Ask your AI coach</h3>
        <p className="mt-1 text-sm text-muted-foreground">A weekly plan and a ranked list of what to fix next, grounded in your LeetCode, Codeforces, GitHub and practice numbers.</p>
        <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">Open coach<ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" /></span>
      </div>
    </Link>
  );
}

type Week = { solves: number; activeDays: number; contributions: number; quizzes: number; quizAccuracy: number | null; interviews: number };
function Delta({ now, prev, unit = "" }: { now: number | null; prev: number | null; unit?: string }) {
  if (now === null || prev === null) return <span className="text-xs text-muted-foreground">no comparison</span>;
  const d = now - prev, Icon = d > 0 ? ArrowUp : d < 0 ? ArrowDown : Minus;
  return <span className={`inline-flex items-center gap-0.5 text-xs tabular-nums ${d > 0 ? "text-success" : d < 0 ? "text-destructive" : "text-muted-foreground"}`}><Icon className="size-3" />{d > 0 ? "+" : ""}{d}{unit}</span>;
}
/** Last 7 days vs the 7 before: arrows + deltas. */
export function WeeklyCard({ thisWeek: a, lastWeek: b }: { thisWeek: Week; lastWeek: Week }) {
  const rows: { label: string; now: number | null; prev: number | null; unit?: string }[] = [
    { label: "Solves & submissions", now: a.solves, prev: b.solves }, { label: "Active days", now: a.activeDays, prev: b.activeDays },
    { label: "GitHub contributions", now: a.contributions, prev: b.contributions },
    { label: "Quiz accuracy", now: a.quizAccuracy, prev: b.quizAccuracy, unit: "%" }, { label: "Mock interviews", now: a.interviews, prev: b.interviews },
  ];
  const quiet = rows.every((r) => !r.now && !r.prev);
  return (
    <div>
      <ul className="divide-y divide-white/8">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="text-muted-foreground">{r.label}</span>
            <span className="flex items-center gap-3"><span className="font-medium tabular-nums">{r.now === null ? "n/a" : `${r.now}${r.unit ?? ""}`}</span><Delta now={r.now} prev={r.prev} unit={r.unit} /></span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] text-muted-foreground">{quiet ? "Nothing in the last 14 days. One solve starts your week." : "Last 7 days vs the 7 before."}</p>
    </div>
  );
}
