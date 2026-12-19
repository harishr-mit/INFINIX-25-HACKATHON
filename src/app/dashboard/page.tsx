import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarCheck, CalendarRange, Flame, Lightbulb, ListChecks, Target, TrendingDown, TrendingUp, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { dayKey } from "@/lib/analytics/streak";
import { CANON_TOPICS, canonTopic } from "@/lib/analytics/topics";
import { getUnified } from "@/lib/analytics/unified";
import { BentoCard, BentoGrid, PageShell, Ring, StatCard } from "@/components/kit";
import { BuiltinCard, CodeforcesCard, CoachTeaser, ConnectCard, GitHubCard, LeetCodeCard, WeeklyCard } from "@/components/dashboard/cards";
import { LineC } from "@/components/analytics/charts";
import { UnifiedHeatmap } from "@/components/dashboard/heatmap";

export const metadata = { title: "Dashboard | PlacePrep" };
const CORE = ["arrays", "strings", "hashing", "binary-search", "trees", "graphs", "dp", "greedy"];
const verdict = (r: number) => (r < 25 ? "Just getting started" : r < 50 ? "Building momentum" : r < 75 ? "Getting interview-ready" : "Placement ready");
const KIND = { strength: { icon: TrendingUp, c: "text-success" }, weakness: { icon: TrendingDown, c: "text-destructive" }, tip: { icon: Lightbulb, c: "text-warning" } } as const;

export default async function Dashboard() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login");
  const [u, { data: tasks }, { data: me }] = await Promise.all([
    getUnified(),
    sb.from("planner_tasks").select("title, done").eq("user_id", user.id).eq("date", dayKey(new Date())).order("id"),
    sb.from("profiles").select("full_name, role").eq("id", user.id).single(),
  ]);
  if (me?.role === "admin") redirect("/admin"); // admins have no practice data; their home is the cohort view
  const { totals: t, platforms: p, builtin: b } = u;
  const first = me?.full_name?.split(" ")[0];
  const lever = [...u.breakdown].sort((a, c) => (100 - c.score) * c.weight - (100 - a.score) * a.weight)[0];

  // topics: ranked bars (strongest first), focus = weakest started + untouched core topics
  const dsaSlug = new Map(b.ds.topics.flatMap((x) => { const k = canonTopic(x.slug) ?? canonTopic(x.name); return k && x.area === "dsa" ? [[k, x.slug] as const] : []; }));
  const href = (s: string) => (dsaSlug.has(s) ? `/dsa/${dsaSlug.get(s)}` : "/analytics?tab=coding");
  const ranked = [...u.topics].sort((a, c) => c.total - a.total);
  const maxTotal = Math.max(1, ranked[0]?.total ?? 1);
  const started = u.topics.filter((x) => x.total > 0).sort((a, c) => a.score - c.score).slice(0, 3);
  const untouched = u.topics.filter((x) => x.total === 0 && CORE.includes(x.slug)).slice(0, 2);
  const focus = [...untouched, ...started].slice(0, 5);
  const done = tasks?.filter((x) => x.done).length ?? 0;

  return (
    <PageShell width="wide" title={<>Welcome back{first ? `, ${first}` : ""}</>} subtitle="Your command center: every platform and every practice area in one readiness score.">
      <BentoGrid>
        <BentoCard span={12} className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute -left-16 -top-20 size-72 rounded-full bg-primary/25 blur-3xl" />
          <div className="relative grid items-center gap-6 md:grid-cols-[auto_1fr]">
            <div className="flex flex-col items-center gap-2">
              <Ring value={u.readiness} size={184} stroke={14}><div><div className="text-5xl font-semibold tabular-nums text-gradient">{u.readiness}</div><div className="text-xs text-muted-foreground">/ 100 readiness</div></div></Ring>
              <div className="text-center"><div className="font-medium">{verdict(u.readiness)}</div><div className="text-xs text-muted-foreground">Biggest lever: <span className="text-foreground">{lever.label}</span> ({lever.score}/100)</div></div>
            </div>
            <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {u.breakdown.map((x) => (
                <div key={x.key} title={x.detail}>
                  <div className="flex items-baseline justify-between text-sm"><span>{x.label}</span><span className="tabular-nums text-muted-foreground">{x.score}<span className="text-[10px]"> · {Math.round(x.weight * 100)}%</span></span></div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-gradient" style={{ width: `${Math.max(x.score ? 3 : 0, x.score)}%` }} /></div>
                  <div className="mt-1 truncate text-xs text-muted-foreground">{x.detail}</div>
                </div>
              ))}
            </div>
          </div>
        </BentoCard>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-12 lg:grid-cols-4">
          <StatCard label="Current streak" icon={Flame} value={t.currentStreak} suffix={t.currentStreak === 1 ? " day" : " days"} hint={`longest ${t.longestStreak}`} />
          <StatCard label="Active days (year)" icon={CalendarCheck} value={t.activeDays} hint="any platform or practice" />
          <StatCard label="Problems solved" icon={Trophy} value={t.solved} hint={`${t.easy}E · ${t.medium}M · ${t.hard}H across platforms`} />
          <StatCard label="Contests & interviews" icon={Target} value={t.contests + t.interviews} hint={`${t.contests} contests · ${t.interviews} mock interviews`} />
        </div>

        {p.leetcode ? <LeetCodeCard r={p.leetcode} /> : <ConnectCard platform="leetcode" text="Bring in your solved count, difficulty split and contest rating." />}
        {p.codeforces ? <CodeforcesCard r={p.codeforces} /> : <ConnectCard platform="codeforces" text="Track your rating curve, rank and tag-wise solves." />}
        {p.github ? <GitHubCard r={p.github} contributions={t.contributions} /> : <ConnectCard platform="github" text="Show contributions, top languages and stars." />}
        <BuiltinCard quizzes={t.quizzes} interviews={t.interviews} solved={b.metrics.solved} projects={b.projects.length} />

        <BentoCard span={7} title="Readiness over time (estimated)" icon={TrendingUp}>
          {u.readinessTrend.length >= 2 ? <LineC data={u.readinessTrend.map((m) => ({ x: m.month, y: m.readiness }))} name="Readiness" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} height={210} /> : <p className="text-sm text-muted-foreground">Not enough history yet. Keep practising and connect a platform to see the curve.</p>}
          <p className="mt-2 text-[11px] text-muted-foreground">Estimated: month-end snapshots rebuilt from your activity calendar, rating history, quizzes and interviews. The last point is today&apos;s score.</p>
        </BentoCard>
        <BentoCard span={5} title="This week vs last week" icon={CalendarRange}><WeeklyCard {...u.weekly} /></BentoCard>

        <BentoCard span={12} title="Activity across everything, last 12 months" icon={CalendarCheck}><UnifiedHeatmap days={u.calendar} /></BentoCard>

        <BentoCard span={7} title="Topic coverage (solved across all platforms)" icon={Trophy} action={<Link href="/analytics?tab=coding" className="text-xs text-primary">full matrix</Link>}>
          <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
            {ranked.slice(0, 12).map((x) => (
              <Link key={x.slug} href={href(x.slug)} className="block rounded-md py-0.5 hover:bg-white/5">
                <div className="flex justify-between text-sm"><span>{x.name}</span><span className="tabular-nums text-muted-foreground">{x.total}</span></div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-gradient" style={{ width: `${(100 * x.total) / maxTotal}%` }} /></div>
              </Link>
            ))}
          </div>
          {!ranked.some((x) => x.total > 0) && <p className="text-sm text-muted-foreground">Nothing solved yet. Connect a platform or solve a problem.</p>}
        </BentoCard>
        <BentoCard span={5} title="Focus next" icon={Target}>
          <ul className="space-y-2">
            {focus.map((x) => (
              <li key={x.slug}><Link href={href(x.slug)} className="flex items-center justify-between gap-3 rounded-lg bg-white/4 px-3 py-2 text-sm hover:bg-white/8">
                <span><span className="font-medium">{x.name}</span><span className="block text-xs text-muted-foreground">{x.total ? `${x.total} solved, score ${x.score}` : "not started"}</span></span>
                <span className="text-xs text-primary">practise</span></Link></li>
            ))}
            {!focus.length && <li className="text-sm text-muted-foreground">Start any topic to get recommendations.</li>}
          </ul>
          <p className="mt-3 text-[11px] text-muted-foreground">Weakest started topics plus core topics you have not touched ({CANON_TOPICS.length} tracked).</p>
        </BentoCard>

        <BentoCard span={7} title="Insights" icon={Lightbulb}>
          <ul className="grid gap-2 sm:grid-cols-2">
            {u.insights.map((i, n) => { const K = KIND[i.kind]; const body = <><K.icon className={`mt-0.5 size-4 shrink-0 ${K.c}`} /><span>{i.text}</span></>;
              return <li key={n}>{i.href ? <Link href={i.href} className="flex gap-2 rounded-lg bg-white/4 p-2.5 text-sm hover:bg-white/8">{body}</Link> : <div className="flex gap-2 rounded-lg bg-white/4 p-2.5 text-sm">{body}</div>}</li>; })}
          </ul>
        </BentoCard>
        <div className="grid gap-4 lg:col-span-5 sm:col-span-6">
          <CoachTeaser />
          <BentoCard span={12} title="Today's plan" icon={ListChecks} action={<Link href="/goals" className="text-xs text-primary">planner</Link>} className="lg:col-span-12">
            <div className="text-2xl font-semibold">{done}/{tasks?.length ?? 0}<span className="ml-1 text-sm font-normal text-muted-foreground">done</span></div>
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
              {tasks?.slice(0, 3).map((x, i) => <li key={i} className={x.done ? "line-through" : ""}>{x.title}</li>)}
              {(tasks?.length ?? 0) > 3 && <li className="text-xs">+{tasks!.length - 3} more</li>}
              {!tasks?.length && <li>No tasks today. Set a target goal and the planner fills this in.</li>}
            </ul>
          </BentoCard>
        </div>
      </BentoGrid>
    </PageShell>
  );
}
