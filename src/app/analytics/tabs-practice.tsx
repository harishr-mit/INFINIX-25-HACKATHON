import { BrainCircuit, Calculator, Clock, MessagesSquare, Radar, TrendingUp, Users } from "lucide-react";
import { BentoGrid, StatCard } from "@/components/kit";
import { ColsC, DonutC, LineC, RadarC } from "@/components/analytics/charts";
import { BarList, NoData, Panel, pct } from "@/components/analytics/parts";
import { aptitudeAreas, interviewSummary, quizTrend } from "@/lib/analytics/readiness";
import type { Ctx } from "./ctx";

const day = (t: string) => new Date(t).toLocaleDateString("en-CA");

export function Practice({ ds }: Ctx) {
  const areas = aptitudeAreas(ds), quiz = quizTrend(ds, 30), iv = interviewSummary(ds);
  const tried = areas.filter((a) => a.attempts > 0);
  const bestA = [...tried].sort((a, b) => b.accuracy - a.accuracy), totalAttempts = ds.attempts.length;
  const totalQ = ds.attempts.reduce((s, a) => s + a.total, 0), acc = pct(ds.attempts.reduce((s, a) => s + a.score, 0), totalQ);
  // per-topic accuracy inside the aptitude area
  const byTopic = ds.topics.filter((t) => t.area !== "dsa").map((t) => {
    const at = ds.attempts.filter((a) => a.topic_id === t.id), q = at.reduce((s, a) => s + a.total, 0);
    return { label: t.name, value: pct(at.reduce((s, a) => s + a.score, 0), q), n: at.length };
  }).filter((t) => t.n > 0).sort((a, b) => a.value - b.value);
  const perWeek = new Map<string, number>();
  ds.attempts.forEach((a) => { const d = new Date(a.created_at); d.setDate(d.getDate() - d.getDay()); perWeek.set(day(d.toISOString()), (perWeek.get(day(d.toISOString())) ?? 0) + 1); });
  const weekly = [...perWeek].sort(([a], [b]) => a.localeCompare(b)).slice(-12).map(([k, n]) => ({ name: `${+k.slice(8)}/${+k.slice(5, 7)}`, value: n }));
  const first = quiz.slice(0, Math.ceil(quiz.length / 2)), second = quiz.slice(Math.ceil(quiz.length / 2));
  const avg = (xs: { accuracy: number }[]) => (xs.length ? xs.reduce((s, x) => s + x.accuracy, 0) / xs.length : 0);
  const trendDelta = quiz.length >= 4 ? Math.round(avg(second) - avg(first)) : null;

  const done = ds.interviews.filter((i) => i.status === "completed");
  const byType = Object.entries(done.reduce<Record<string, number>>((m, i) => ({ ...m, [i.type]: (m[i.type] ?? 0) + 1 }), {})).map(([name, value]) => ({ name, value }));
  const rad = [...iv.radar].sort((a, b) => b.value - a.value);
  const ivDelta = iv.trend.length >= 2 ? +(iv.trend[iv.trend.length - 1].score - iv.trend[0].score).toFixed(1) : null;
  const avgTime = tried.length ? Math.round(tried.reduce((s, a) => s + a.avgTime, 0) / tried.length) : 0;

  return (
    <BentoGrid>
      <div className="grid gap-4 sm:col-span-6 sm:grid-cols-2 lg:col-span-12 lg:grid-cols-4">
        <StatCard label="Quiz attempts" value={totalAttempts} icon={Calculator} hint={`${totalQ} questions answered`} />
        <StatCard label="Quiz accuracy" value={acc} suffix="%" icon={BrainCircuit} hint={avgTime ? `~${avgTime}s per quiz` : undefined} />
        <StatCard label="Interviews done" value={iv.count} icon={Users} hint={`${ds.interviews.length - done.length} pending`} />
        <StatCard label="Interview average" value={iv.average} suffix=" / 5" icon={MessagesSquare} hint={ivDelta !== null ? `${ivDelta >= 0 ? "+" : ""}${ivDelta} since first` : undefined} />
      </div>

      <Panel span={5} title="Aptitude accuracy by area" icon={Calculator} caption={bestA.length ? `${bestA[0].label} is strongest (${bestA[0].accuracy}%)${bestA.length > 1 ? `; ${bestA[bestA.length - 1].label} trails at ${bestA[bestA.length - 1].accuracy}%` : ""}.` : undefined}>
        {tried.length ? <ColsC data={areas.map((a) => ({ name: a.label, value: a.accuracy }))} series={[{ key: "value", name: "Accuracy %", color: "var(--chart-3)" }]} domain={[0, 100]} unit="%" /> : <NoData text="Take an aptitude quiz to see accuracy" />}
      </Panel>
      <Panel span={7} title="Quiz accuracy over time" icon={TrendingUp} caption={trendDelta !== null ? `Recent quizzes are ${Math.abs(trendDelta)} points ${trendDelta >= 0 ? "higher" : "lower"} than your earlier ones.` : quiz.length ? "Take a few more quizzes to see a trend." : undefined}>
        {quiz.length ? <LineC data={quiz.map((q) => ({ x: q.day, y: q.accuracy }))} name="Accuracy %" color="var(--chart-3)" domain={[0, 100]} /> : <NoData />}
      </Panel>
      <Panel span={6} title="Accuracy by aptitude topic" icon={BrainCircuit} caption={byTopic.length ? `Weakest: ${byTopic[0].label} (${byTopic[0].value}%). Practise it next.` : undefined}>
        <BarList max={100} unit="%" color="var(--chart-3)" items={byTopic.slice(0, 10).map((t) => ({ label: t.label, value: t.value, sub: `${t.n}x` }))} />
      </Panel>
      <Panel span={6} title="Attempts per week" icon={Clock} caption={weekly.length ? `${weekly.reduce((s, w) => s + w.value, 0)} attempts in the last ${weekly.length} active weeks.` : undefined}>
        {weekly.length ? <ColsC data={weekly} x="name" series={[{ key: "value", name: "Attempts", color: "var(--chart-2)" }]} /> : <NoData />}
      </Panel>

      <Panel span={5} title="Interview rubric" icon={Radar} caption={iv.count ? `Best: ${rad[0].label} (${rad[0].value}). Improve ${rad[rad.length - 1].label} (${rad[rad.length - 1].value}).` : undefined}>
        {iv.count ? <RadarC data={iv.radar} max={5} name="Average (1-5)" /> : <NoData text="Complete a mock interview to see your rubric" />}
      </Panel>
      <Panel span={7} title="Interview score trend" icon={TrendingUp} caption={ivDelta !== null ? `${ivDelta >= 0 ? "Up" : "Down"} ${Math.abs(ivDelta)} since your first interview.` : iv.count ? "One interview so far: do another to see a trend." : undefined}>
        {iv.trend.length ? <LineC data={iv.trend.map((t) => ({ x: t.day, y: t.score }))} name="Score (1-5)" color="var(--chart-5)" domain={[0, 5]} /> : <NoData />}
      </Panel>
      <Panel span={6} title="Rubric dimensions" icon={MessagesSquare} caption={iv.count ? `Average across ${iv.count} interview${iv.count === 1 ? "" : "s"}.` : undefined}>
        {iv.count ? <BarList max={5} color="var(--chart-5)" items={rad.map((r) => ({ label: r.label, value: r.value }))} /> : <NoData />}
      </Panel>
      <Panel span={6} title="Interviews by type" icon={Users} caption={byType[0] ? `${[...byType].sort((a, b) => b.value - a.value)[0].name} interviews are most common.` : undefined}>
        {byType.length ? <DonutC data={byType} height={200} /> : <NoData />}
      </Panel>
    </BentoGrid>
  );
}
