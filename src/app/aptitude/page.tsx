import Link from "next/link";
import { BarChart3, Clock, Target, TrendingUp } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { BentoCard, BentoGrid, EmptyState, PageShell, SectionHeader, StatCard } from "@/components/kit";
import { TrendLine } from "@/components/charts";
import { BarRow, fmtDur, shortDay } from "@/app/dsa/parts";

const AREAS = [["quant", "Quantitative"], ["logical", "Logical reasoning"], ["verbal", "Verbal"]] as const;

export default async function Aptitude() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: topics }, { data: quizzes }, { data: attempts }] = await Promise.all([
    sb.from("topics").select("id, slug, name").eq("area", "aptitude").order("sort"),
    sb.from("quizzes").select("id, topic_id, title, kind, time_limit_s, questions"),
    sb.from("quiz_attempts").select("quiz_id, score, total, time_taken_s, created_at").eq("user_id", user!.id).order("created_at", { ascending: false }),
  ]);
  const all = attempts ?? [];
  const acc = (x: { score: number; total: number }) => Math.round((x.score / x.total) * 100);
  const stats = (quizId: number) => {
    const a = all.filter((x) => x.quiz_id === quizId);
    if (!a.length) return null;
    return { n: a.length, best: Math.max(...a.map(acc)), last: acc(a[0]), avgTime: Math.round(a.reduce((s, x) => s + x.time_taken_s, 0) / a.length) };
  };
  const areaOf = (quizId: number) => {
    const q = quizzes?.find((x) => x.id === quizId), slug = topics?.find((t) => t.id === q?.topic_id)?.slug ?? "";
    return AREAS.find(([p]) => slug.startsWith(p + "-"))?.[1];
  };
  const byArea = AREAS.map(([, label]) => {
    const a = all.filter((x) => areaOf(x.quiz_id) === label);
    return { label, n: a.length, acc: a.length ? Math.round(a.reduce((s, x) => s + acc(x), 0) / a.length) : 0 };
  });
  const totalQ = all.reduce((s, x) => s + x.total, 0);
  const avgPerQ = totalQ ? all.reduce((s, x) => s + x.time_taken_s, 0) / totalQ : 0;
  const avgAcc = all.length ? Math.round(all.reduce((s, x) => s + acc(x), 0) / all.length) : 0;
  const best = all.length ? Math.max(...all.map(acc)) : 0, last = all.length ? acc(all[0]) : 0;
  const trend = [...all].reverse().map((x) => ({ day: shortDay(x.created_at), acc: acc(x) }));

  const card = (q: NonNullable<typeof quizzes>[number], title: string) => {
    const s = stats(q.id);
    return (
      <Link key={q.id} href={`/aptitude/${q.id}`} className="glass lift fade-up block p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium">{title}</span>
          <span className="shrink-0 rounded-full bg-white/8 px-2.5 py-0.5 text-xs text-muted-foreground">{(q.questions as unknown[]).length} questions · {Math.round(q.time_limit_s / 60)} min</span>
        </div>
        <div className="mt-3"><BarRow label={s ? `${s.n} attempt${s.n > 1 ? "s" : ""} · last ${s.last}% · avg ${fmtDur(s.avgTime)}` : "Not attempted yet"} value={s?.best ?? 0} max={100} right={s ? `best ${s.best}%` : undefined} color="var(--chart-2)" /></div>
      </Link>
    );
  };
  const mock = quizzes?.find((q) => q.kind === "mock");
  return (
    <PageShell title="Aptitude" subtitle="Pick a quiz, press Start and answer before the timer ends. Your accuracy per area feeds your dashboard.">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Attempts" value={all.length} icon={Target} />
        <StatCard label="Average accuracy" value={avgAcc} suffix="%" icon={BarChart3} />
        <StatCard label="Avg time per question" value={all.length ? fmtDur(avgPerQ) : "–"} icon={Clock} />
        <StatCard label="Best vs last" value={all.length ? `${best}% / ${last}%` : "–"} icon={TrendingUp} hint={all.length ? (last >= best ? "Last attempt is your best" : `${best - last} points below your best`) : undefined} />
      </div>
      {all.length > 0 ? (
        <BentoGrid>
          <BentoCard span={5} title="Accuracy by area" icon={BarChart3}><div className="space-y-3">{byArea.map((a) => <BarRow key={a.label} label={a.label} value={a.acc} max={100} right={a.n ? `${a.acc}% · ${a.n} attempts` : "not started"} color="var(--chart-1)" />)}</div></BentoCard>
          <BentoCard span={7} title="Accuracy over time" icon={TrendingUp}><TrendLine data={trend} yKey="acc" name="Accuracy (%)" domain={[0, 100]} /></BentoCard>
        </BentoGrid>
      ) : <EmptyState icon={Target} title="No attempts yet" hint="Take your first quiz below and your analytics will appear here." />}
      {mock && <section className="space-y-2"><SectionHeader title="Mock test" />{card(mock, mock.title)}</section>}
      {AREAS.map(([prefix, label]) => (
        <section key={prefix} className="space-y-2">
          <SectionHeader title={label} />
          <div className="grid gap-3 md:grid-cols-2">
            {topics?.filter((t) => t.slug.startsWith(prefix + "-")).map((t) => {
              const q = quizzes?.find((x) => x.topic_id === t.id);
              return q ? card(q, t.name) : null;
            })}
          </div>
        </section>
      ))}
    </PageShell>
  );
}
