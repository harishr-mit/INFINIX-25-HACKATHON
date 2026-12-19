import { Activity, AlertTriangle, CalendarDays, Clock, Flame, Layers, Lightbulb, PieChart, Radar, Sparkles, Target, Trophy, TrendingUp, CheckCircle2 } from "lucide-react";
import { BentoGrid, StatCard } from "@/components/kit";
import { ColsC, DonutC, LineC, RadarC } from "@/components/analytics/charts";
import { BarList, CalHeat, MONTHS, NoData, Panel, WEEKDAYS, dowOf, pct, sum } from "@/components/analytics/parts";
import type { Ctx } from "./ctx";

// shortcut: hours bucketed in IST (UTC+5:30), the audience's zone; make it a per-user setting if this goes international.
const istHour = (ms: number) => Math.floor(((new Date(ms).getUTCHours() * 60 + new Date(ms).getUTCMinutes() + 330) / 60) % 24);
const hourLabel = (h: number) => `${h % 12 || 12}${h < 12 ? "a" : "p"}`;

/** Timestamped events we can place on a clock: LC recent AC, CF recent solves, built-in submissions + quiz attempts. */
function events({ u, ds }: Ctx) {
  const lc = u.platforms.leetcode?.data.recentAc.map((r) => r.ts * 1000) ?? [];
  const cf = u.platforms.codeforces?.data.recentSolved.map((r) => r.ts * 1000) ?? [];
  const bi = [...ds.submissions.map((s) => +new Date(s.created_at)), ...ds.attempts.map((a) => +new Date(a.created_at))];
  return [...lc, ...cf, ...bi].filter(Number.isFinite);
}

export function weekdayData(cal: { date: string; total: number }[]) {
  const t = Array(7).fill(0), a = Array(7).fill(0);
  cal.forEach((d) => { t[dowOf(d.date)] += d.total; if (d.total > 0) a[dowOf(d.date)]++; });
  return WEEKDAYS.map((name, i) => ({ name, value: t[i], active: a[i] }));
}
const best = <T extends { value: number }>(xs: T[]) => xs.reduce((m, x) => (x.value > m.value ? x : m), xs[0]);

function monthly(cal: { date: string; total: number }[], metric: "sum" | "days") {
  const m = new Map<string, number>();
  cal.forEach((d) => m.set(d.date.slice(0, 7), (m.get(d.date.slice(0, 7)) ?? 0) + (metric === "sum" ? d.total : d.total > 0 ? 1 : 0)));
  return [...m].sort(([a], [b]) => a.localeCompare(b)).slice(-12).map(([k, value]) => ({ name: MONTHS[+k.slice(5) - 1], value }));
}

export function Overview(c: Ctx) {
  const { u, ds } = c;
  const lc = u.platforms.leetcode?.data, cf = u.platforms.codeforces?.data;
  const cal = u.calendar;
  const builtinSolved = new Set(ds.submissions.filter((s) => s.status === "accepted").map((s) => s.problem_id)).size + ds.manual.length;
  const share = [
    { name: "LeetCode", value: lc?.solved.all ?? 0, color: "var(--chart-4)" }, { name: "Codeforces", value: cf?.solved ?? 0, color: "var(--chart-6)" },
    { name: "PlacePrep", value: builtinSolved, color: "var(--chart-1)" },
  ].filter((s) => s.value > 0);
  const shareTotal = sum(share.map((s) => s.value));
  const topShare = share.length ? best(share) : null;
  const wd = weekdayData(cal), bestDay = best(wd);
  const ev = events(c), hours = Array.from({ length: 24 }, (_, h) => ({ name: hourLabel(h), value: ev.filter((t) => istHour(t) === h).length }));
  const peak = best(hours);
  const recent = sum(cal.slice(-30).map((d) => d.total)), prev = sum(cal.slice(-60, -30).map((d) => d.total));
  const bd = [...u.breakdown].sort((a, b) => b.score - a.score);
  const heat = cal.map((d) => ({ date: d.date, count: d.total }));

  return (
    <BentoGrid>
      <div className="grid gap-4 sm:col-span-6 sm:grid-cols-2 lg:col-span-12 lg:grid-cols-6">
        <StatCard label="Readiness" value={u.readiness} suffix="%" icon={Target} hint="weighted across 6 areas" />
        <StatCard label="Problems solved" value={u.totals.solved} icon={CheckCircle2} hint={`${u.totals.easy}E · ${u.totals.medium}M · ${u.totals.hard}H`} />
        <StatCard label="Contributions" value={u.totals.contributions} icon={Activity} hint="GitHub, last year" />
        <StatCard label="Contests" value={u.totals.contests} icon={Trophy} hint="LeetCode + Codeforces" />
        <StatCard label="Active days" value={u.totals.activeDays} icon={CalendarDays} hint="last 365 days" />
        <StatCard label="Current streak" value={u.totals.currentStreak} suffix=" d" icon={Flame} hint={`best ${u.totals.longestStreak} d`} />
      </div>

      <Panel span={5} title="Readiness breakdown" icon={Radar} caption={bd.length ? `Strongest: ${bd[0].label} (${bd[0].score}). Weakest: ${bd[bd.length - 1].label} (${bd[bd.length - 1].score}).` : undefined}>
        <RadarC data={u.breakdown.map((b) => ({ label: b.label, value: b.score }))} />
      </Panel>
      <Panel span={7} title="Readiness over time (estimated)" icon={TrendingUp}
        caption={u.readinessTrend.length >= 2 ? `Estimated from month-end snapshots of your activity, ratings, quizzes and interviews: ${u.readinessTrend[0].readiness} in ${u.readinessTrend[0].month}, ${u.readiness} now. Last 30 days: ${recent} actions${prev ? `, ${recent >= prev ? "up" : "down"} ${Math.abs(pct(recent - prev, prev))}% vs the 30 before` : ""}.` : "Not enough history for a trend yet."}>
        {u.readinessTrend.length >= 2 ? <LineC data={u.readinessTrend.map((m) => ({ x: m.month, y: m.readiness }))} name="Readiness" color="var(--chart-2)" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} /> : <NoData />}
      </Panel>

      <Panel span={12} title="Combined activity heatmap" icon={CalendarDays} caption={`${u.totals.activeDays} active days across LeetCode, Codeforces, GitHub and PlacePrep; longest streak ${u.totals.longestStreak} days.`}>
        <CalHeat days={heat} unit="actions" />
      </Panel>

      <Panel span={4} title="Where your solves come from" icon={PieChart} caption={topShare ? `${topShare.name} is ${pct(topShare.value, shareTotal)}% of your ${shareTotal} solves.` : undefined} empty={share.length ? undefined : "a platform"}>
        <DonutC data={share} />
      </Panel>
      <Panel span={4} title="Activity by weekday" icon={CalendarDays} caption={sum(wd.map((d) => d.value)) ? `${bestDay.name} is your busiest day (${pct(bestDay.value, sum(wd.map((d) => d.value)))}% of all activity).` : undefined}>
        <ColsC data={wd} x="name" series={[{ key: "value", name: "Actions", color: "var(--chart-1)" }]} />
      </Panel>
      <Panel span={4} title="Activity by hour (IST)" icon={Clock} caption={ev.length ? `You peak around ${hourLabel(hours.indexOf(peak))} (IST), from ${ev.length} timestamped events.` : "No timestamped submissions yet."}>
        <ColsC data={hours} x="name" series={[{ key: "value", name: "Events", color: "var(--chart-5)" }]} />
      </Panel>

      <Panel span={12} title="Insights" icon={Lightbulb} caption="Rule-based from your connected data; the Coach page turns these into a plan.">
        {u.insights.length ? (
          <ul className="grid gap-2 sm:grid-cols-2">
            {u.insights.map((i, k) => (
              <li key={k} className="flex items-start gap-2 rounded-lg bg-white/4 p-3 text-sm">
                {i.kind === "strength" ? <Sparkles className="mt-0.5 size-4 shrink-0 text-success" /> : i.kind === "weakness" ? <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" /> : <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" />}
                {i.href ? <a href={i.href} className="hover:underline">{i.text}</a> : i.text}
              </li>
            ))}
          </ul>
        ) : <NoData text="Connect a platform or practise to generate insights" />}
      </Panel>
    </BentoGrid>
  );
}

const heatBg = (v: number, max: number) => (v <= 0 ? "oklch(1 0 0 / 0.04)" : `oklch(0.66 0.2 285 / ${(0.15 + 0.7 * Math.min(1, v / (max || 1))).toFixed(2)})`);

export function Topics({ u, ds }: Ctx) {
  const t = u.topics, mx = (k: "leetcode" | "codeforces" | "builtin") => Math.max(...t.map((x) => x[k]), 1);
  const started = t.filter((x) => x.total > 0).sort((a, b) => b.score - a.score);
  const weak = [...t].sort((a, b) => a.score - b.score).slice(0, 4);
  // built-in difficulty mix per DSA topic (LeetCode/Codeforces expose difficulty only in aggregate, shown on their tabs)
  const solved = new Set(ds.submissions.filter((s) => s.status === "accepted").map((s) => s.problem_id));
  const mix = ds.topics.filter((x) => x.area === "dsa").map((tp) => {
    const ps = ds.problems.filter((p) => p.topic_id === tp.id && solved.has(p.id));
    const man = ds.manual.filter((m) => m.topic_id === tp.id);
    const n = (d: string) => ps.filter((p) => p.difficulty === d).length + man.filter((m) => (m.difficulty ?? "medium") === d).length;
    return { name: tp.name, easy: n("easy"), medium: n("medium"), hard: n("hard") };
  }).filter((r) => r.easy + r.medium + r.hard > 0);
  return (
    <BentoGrid>
      <Panel span={8} title="Topic × source matrix" icon={Layers} caption={started.length ? `Strongest: ${started.slice(0, 2).map((x) => x.name).join(", ")}. Weakest: ${weak.slice(0, 2).map((x) => x.name).join(", ")}. Shade = solves relative to your best topic on that source.` : "Solve problems to fill the matrix."} className="overflow-x-auto">
        <table className="w-full min-w-[34rem] text-sm">
          <thead><tr className="text-left text-xs text-muted-foreground"><th className="pb-2 font-medium">Topic</th><th className="pb-2 text-center font-medium">LeetCode</th><th className="pb-2 text-center font-medium">Codeforces</th><th className="pb-2 text-center font-medium">PlacePrep</th><th className="w-40 pb-2 font-medium">Coverage score</th></tr></thead>
          <tbody>
            {t.map((x) => (
              <tr key={x.slug} className="border-t border-white/6">
                <td className="py-1.5 pr-2">{x.name}</td>
                {(["leetcode", "codeforces", "builtin"] as const).map((k) => <td key={k} className="p-1 text-center"><span className="block rounded-md py-1 text-xs tabular-nums" style={{ background: heatBg(x[k], mx(k)) }}>{x[k]}</span></td>)}
                <td className="py-1.5"><div className="flex items-center gap-2"><span className="h-2 flex-1 overflow-hidden rounded-full bg-white/8"><span className="block h-full rounded-full bg-brand-gradient" style={{ width: `${x.score}%` }} /></span><span className="w-7 text-right text-xs tabular-nums">{x.score}</span></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <div className="grid content-start gap-4 sm:col-span-6 lg:col-span-4">
        <Panel span={12} title="Strongest topics" icon={Sparkles} caption="Highest combined coverage across sources.">
          <BarList items={started.slice(0, 5).map((x) => ({ label: x.name, value: x.score, color: "var(--success)" }))} max={100} />
        </Panel>
        <Panel span={12} title="Weakest topics" icon={AlertTriangle} caption={weak[0] ? `${weak[0].name} needs attention first (${weak[0].total} solves).` : undefined}>
          <BarList items={weak.map((x) => ({ label: x.name, value: x.score, color: "var(--warning)" }))} max={100} />
        </Panel>
      </div>
      <Panel span={12} title="Difficulty mix per topic (PlacePrep practice)" icon={Layers} caption={mix.length ? `Hard problems appear in ${mix.filter((r) => r.hard).length} of ${mix.length} practised topics.` : undefined}>
        {mix.length ? <ColsC data={mix} x="name" stacked height={260} series={[{ key: "easy", name: "Easy", color: "var(--chart-3)" }, { key: "medium", name: "Medium", color: "var(--chart-4)" }, { key: "hard", name: "Hard", color: "var(--chart-5)" }]} /> : <NoData text="Solve built-in problems to see the mix" />}
      </Panel>
    </BentoGrid>
  );
}

/** Longest run of zero-activity days between the first and last active day, plus days since the last activity. */
export function gaps(cal: { date: string; total: number }[]) {
  let longest = 0, run = 0, seen = false, since = 0;
  for (const d of cal) { if (d.total > 0) { seen = true; run = 0; since = 0; } else if (seen) { run++; since++; longest = Math.max(longest, run); } }
  return { longest, since };
}

export function Consistency({ u, streak }: Ctx) {
  const cal = u.calendar, lc = u.platforms.leetcode?.data, cf = u.platforms.codeforces?.data, gh = u.platforms.github?.data;
  const rows = [
    { name: "Combined", cur: u.totals.currentStreak, max: u.totals.longestStreak }, { name: "PlacePrep", cur: streak.current, max: streak.longest },
    ...(lc ? [{ name: "LeetCode", cur: lc.streak, max: lc.maxStreak }] : []), ...(cf ? [{ name: "Codeforces", cur: cf.streak, max: cf.maxStreak }] : []), ...(gh ? [{ name: "GitHub", cur: gh.streak, max: gh.maxStreak }] : []),
  ];
  const days = monthly(cal, "days"), wd = weekdayData(cal), g = gaps(cal);
  const last90 = cal.slice(-90).filter((d) => d.total > 0).length, score = u.breakdown.find((b) => b.key === "consistency")?.score ?? pct(last90, 90);
  const bestStreak = best(rows.map((r) => ({ ...r, value: r.max })));
  const bestMonth = days.length ? best(days) : null;
  const tot = sum(wd.map((d) => d.value));
  const weekend = pct(wd[0].value + wd[6].value, tot);
  return (
    <BentoGrid>
      <Panel span={4} title="Consistency score" icon={Flame} caption={`${last90} active days in the last 90 (${pct(last90, 90)}%).`}>
        <div className="grid place-items-center py-2"><div className="text-6xl font-semibold tracking-tight text-gradient">{score}</div><div className="text-xs text-muted-foreground">out of 100</div></div>
      </Panel>
      <Panel span={8} title="Streaks per platform" icon={Flame} caption={`${bestStreak.name} holds your longest streak at ${bestStreak.max} days.`}>
        <ColsC data={rows} x="name" series={[{ key: "cur", name: "Current", color: "var(--chart-2)" }, { key: "max", name: "Longest", color: "var(--chart-1)" }]} />
      </Panel>
      <Panel span={7} title="Active days per month" icon={CalendarDays} caption={bestMonth ? `${bestMonth.name} was your most consistent month (${bestMonth.value} active days).` : undefined}>
        {days.length ? <ColsC data={days} x="name" series={[{ key: "value", name: "Active days", color: "var(--chart-3)" }]} /> : <NoData />}
      </Panel>
      <Panel span={5} title="Weekday distribution" icon={Clock} caption={tot ? `${weekend}% of your activity happens on weekends.` : undefined}>
        <ColsC data={wd} x="name" series={[{ key: "active", name: "Active days", color: "var(--chart-6)" }]} />
      </Panel>
      <Panel span={6} title="Gaps" icon={AlertTriangle} caption={g.since ? `Quiet for ${g.since} day${g.since === 1 ? "" : "s"}: practise today to start a new streak.` : "You were active today. Keep it going."}>
        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="rounded-xl bg-white/5 p-4"><div className="text-3xl font-semibold">{g.longest}</div><div className="text-xs text-muted-foreground">longest gap (days)</div></div>
          <div className="rounded-xl bg-white/5 p-4"><div className="text-3xl font-semibold">{g.since}</div><div className="text-xs text-muted-foreground">days since last activity</div></div>
        </div>
      </Panel>
      <Panel span={6} title="Year at a glance" icon={CalendarDays} caption={`${u.totals.activeDays} active days in the last 365.`}>
        <CalHeat days={cal.map((d) => ({ date: d.date, count: d.total }))} unit="actions" />
      </Panel>
    </BentoGrid>
  );
}

