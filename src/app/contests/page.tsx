import { CalendarPlus, ExternalLink, Flame, Timer, Trophy, TrendingUp, Swords } from "lucide-react";
import { BentoCard, BentoGrid, EmptyState, GradientText, PageShell, PlatformBadge, SectionHeader, StatCard } from "@/components/kit";
import { Countdown } from "@/components/contests/countdown";
import { MonthlyChart, RatingChart, type RatingPoint } from "@/components/contests/rating-chart";
import { getUnified } from "@/lib/analytics/unified";
import { calendarUrl, getUpcomingContests, type Contest } from "@/lib/contests";

export const metadata = { title: "Contests" };

const IST = "Asia/Kolkata";
const dayKey = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { timeZone: IST, weekday: "long", day: "numeric", month: "short" });
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { timeZone: IST, hour: "2-digit", minute: "2-digit", hour12: true });
const dur = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}` : `${m}m`);
const weekday = (ts: number) => new Date(ts).toLocaleDateString("en-US", { timeZone: IST, weekday: "long" });

type Ev = { ts: number; p: "LeetCode" | "Codeforces"; delta: number; rank: number; rating: number };

export default async function Contests() {
  const [u, upcoming] = await Promise.all([getUnified(), getUpcomingContests()]);
  const lc = u.platforms.leetcode?.data, cf = u.platforms.codeforces?.data;

  const evs: Ev[] = [];
  (lc?.contestHistory ?? []).forEach((h, i, a) => evs.push({ ts: h.ts * 1000, p: "LeetCode", delta: Math.round(h.rating - (a[i - 1]?.rating ?? h.rating)), rank: h.ranking, rating: h.rating }));
  (cf?.ratingHistory ?? []).forEach((h) => evs.push({ ts: h.ts * 1000, p: "Codeforces", delta: h.delta, rank: h.rank, rating: h.newRating }));
  evs.sort((a, b) => a.ts - b.ts);

  const chart: RatingPoint[] = evs.map((e) => (e.p === "LeetCode" ? { ts: e.ts, lc: Math.round(e.rating) } : { ts: e.ts, cf: e.rating }));
  // contests per month, last 12 months
  const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 11 + i); return d; });
  const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`;
  const perMonth = months.map((d) => ({ m: d.toLocaleDateString("en-US", { month: "short" }), n: evs.filter((e) => key(new Date(e.ts)) === key(d)).length }));
  const active = perMonth.slice(-6).filter((x) => x.n > 0).length;
  const avgDelta = evs.length ? Math.round(evs.reduce((s, e) => s + e.delta, 0) / evs.length) : 0;
  const bestRank = (p: Ev["p"]) => Math.min(...evs.filter((e) => e.p === p).map((e) => e.rank), Infinity);
  const bestLc = bestRank("LeetCode"), bestCf = bestRank("Codeforces");

  // rule-based tip: weekday that dominates the 5 best (by rating gain) performances
  let tip = "Attend a few more rated contests to unlock personalised timing tips.";
  if (evs.length >= 5) {
    const top = [...evs].sort((a, b) => b.delta - a.delta).slice(0, 5);
    const byDay = top.reduce<Record<string, number>>((m, e) => ((m[weekday(e.ts)] = (m[weekday(e.ts)] ?? 0) + 1), m), {});
    const [day, n] = Object.entries(byDay).sort((a, b) => b[1] - a[1])[0];
    tip = n >= 3 ? `${n} of your best 5 performances were on ${day}. Block that slot for upcoming rounds.` : "Your best results are spread across weekdays, so timing is not your bottleneck. Focus on problem speed.";
  }

  const groups = new Map<string, Contest[]>();
  upcoming.slice(0, 30).forEach((c) => groups.set(dayKey(c.start), [...(groups.get(dayKey(c.start)) ?? []), c]));
  const next = upcoming[0];

  return (
    <PageShell width="wide" title={<span className="flex items-center gap-2"><Swords className="size-6 text-primary" /><GradientText>Contest center</GradientText></span>} subtitle="Upcoming rounds across platforms, plus how you perform in them.">
      <BentoGrid>
        <BentoCard span={12} className="text-center sm:py-8">
          {next ? (
            <>
              <div className="text-sm text-muted-foreground">Next contest in</div>
              <div className="text-gradient text-4xl font-semibold sm:text-6xl"><Countdown to={next.start} /></div>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm"><PlatformBadge platform={next.platform === "codechef" ? "builtin" : next.platform} label={false} /><span className="font-medium">{next.name}</span><span className="text-muted-foreground">{dayKey(next.start)}, {time(next.start)} IST</span></div>
            </>
          ) : <EmptyState icon={Timer} title="No upcoming contests found" hint="Contest feeds are temporarily unreachable. Try again in a few minutes." />}
        </BentoCard>

        <BentoCard span={12} title="Upcoming contests" icon={Timer}>
          {groups.size === 0 ? <p className="text-sm text-muted-foreground">Nothing scheduled.</p> : (
            <div className="space-y-4">
              {[...groups].map(([day, list]) => (
                <div key={day}>
                  <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{day}</div>
                  <ul className="divide-y divide-white/10 rounded-xl border border-white/10">
                    {list.map((c) => (
                      <li key={c.url} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-sm">
                        {c.platform === "codechef" ? <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-medium">CodeChef</span> : <PlatformBadge platform={c.platform} />}
                        <a href={c.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate font-medium hover:underline">{c.name}</a>
                        <span className="tabular-nums text-muted-foreground">{time(c.start)} IST · {dur(c.durationMin)}</span>
                        <a href={calendarUrl(c)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline"><CalendarPlus className="size-3.5" />Add to calendar</a>
                        <a href={c.url} target="_blank" rel="noreferrer" aria-label="Open contest" className="text-muted-foreground hover:text-foreground"><ExternalLink className="size-3.5" /></a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </BentoCard>
      </BentoGrid>

      <SectionHeader title="Your contest performance" icon={Trophy} />
      {evs.length === 0 ? (
        <EmptyState icon={Trophy} title={lc || cf ? "No rated contests yet" : "Connect LeetCode or Codeforces"} hint={lc || cf ? "Join an upcoming round above to start your rating history." : "Add your handles in Settings to see rating history, rank and consistency here."} />
      ) : (
        <BentoGrid>
          <StatCard className="lg:col-span-3 sm:col-span-3" label="Contests attended" value={evs.length} icon={Swords} hint={`${lc?.contestHistory.length ?? 0} LC · ${cf?.ratingHistory.length ?? 0} CF`} />
          <StatCard className="lg:col-span-3 sm:col-span-3" label="Avg rating change" value={`${avgDelta > 0 ? "+" : ""}${avgDelta}`} icon={TrendingUp} hint="per contest, both platforms" />
          <StatCard className="lg:col-span-3 sm:col-span-3" label="Best rank" value={bestCf < Infinity ? `#${bestCf}` : bestLc < Infinity ? `#${bestLc}` : "–"} icon={Trophy} hint={[bestLc < Infinity && `LC #${bestLc}`, bestCf < Infinity && `CF #${bestCf}`].filter(Boolean).join(" · ")} />
          <StatCard className="lg:col-span-3 sm:col-span-3" label="Contest consistency" value={`${active}/6`} icon={Flame} hint="of last 6 months with a contest" />
          <BentoCard span={8} title="Rating history" icon={TrendingUp}><RatingChart data={chart} hasLc={!!lc?.contestHistory.length} hasCf={!!cf?.ratingHistory.length} /></BentoCard>
          <BentoCard span={4} title="Contests per month" icon={Flame}>
            <MonthlyChart data={perMonth} />
            <p className="mt-3 rounded-lg bg-primary/10 p-3 text-sm">{tip}</p>
          </BentoCard>
        </BentoGrid>
      )}
      {(!lc || !cf) && evs.length > 0 && <p className="text-xs text-muted-foreground">{!lc ? "LeetCode" : "Codeforces"} is not connected, so its contests are missing from these stats.</p>}
    </PageShell>
  );
}
