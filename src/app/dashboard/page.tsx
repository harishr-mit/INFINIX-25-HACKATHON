import Link from "next/link";
import { redirect } from "next/navigation";
import { createAdmin, createClient } from "@/lib/supabase/server";
import { forUser, loadRaw } from "@/lib/analytics/load";
import { aptitudeAreas, codingSummary, dailySubmissions, focusNext, interviewSummary, percentile, quizTrend } from "@/lib/analytics/readiness";
import { dayKey } from "@/lib/analytics/streak";
import { ChartCard, Tile } from "@/components/chart-card";
import { HBars, RubricRadar, SubmissionsChart, TrendLine } from "@/components/charts";
import { Progress } from "@/components/ui/progress";
import { WidgetToggles } from "@/components/widget-toggles";
import { CATEGORIES } from "@/lib/experiences";

export default async function Dashboard() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [raw, cohortRaw, { data: tasks }, { data: me }] = await Promise.all([
    loadRaw(sb, user!.id),
    loadRaw(createAdmin()), // service role, used only to compute anonymous aggregates for peer comparison
    sb.from("planner_tasks").select("title, done").eq("user_id", user!.id).eq("date", dayKey(new Date())).order("id"),
    sb.from("profiles").select("full_name, role").eq("id", user!.id).single(),
  ]);
  if (me?.role === "admin") redirect("/admin"); // admins have no practice data; their home is the cohort view
  const d = forUser(raw, user!.id);
  // interviewer feedback collected through the interview-log feedback links (RLS returns only the caller's own rows; empty if the migration is not applied yet)
  const { data: ext } = await sb.from("experience_feedback").select("ratings");
  const extAvg = CATEGORIES.map(([k, label]) => ({ label, value: ext?.length ? Math.round((ext.reduce((a, f) => a + Number((f.ratings as Record<string, number>)[k] ?? 0), 0) / ext.length) * 10) / 10 : 0 }));
  const { readiness } = d;
  const focus = focusNext(readiness.topics);
  const coding = codingSummary(d.ds);
  const interviews = interviewSummary(d.ds);
  const areas = aptitudeAreas(d.ds);
  const quiz = quizTrend(d.ds);
  const tasksDone = tasks?.filter((t) => t.done).length ?? 0;

  // peer comparison: cohort = every other student, aggregates only (no names, no rows)
  const others = cohortRaw.profiles.filter((p) => p.id !== user!.id).map((p) => forUser(cohortRaw, p.id).metrics);
  const metricDefs = [
    { label: "Readiness", key: "readiness" as const, unit: "%" }, { label: "Problems solved", key: "solved" as const, unit: "" },
    { label: "Quiz accuracy", key: "quizAccuracy" as const, unit: "%" }, { label: "Current streak", key: "streak" as const, unit: " d" },
  ];
  const peer = metricDefs.map((m) => {
    const vals = others.map((o) => o[m.key]);
    return { ...m, you: d.metrics[m.key], avg: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0, pct: percentile(d.metrics[m.key], vals) };
  });

  const overview = (
    <div className="grid gap-3 md:grid-cols-2">
      <div className="rounded-lg border p-4">
        <div className="text-xs uppercase tracking-wide text-muted-foreground">Placement readiness</div>
        <div className="text-5xl font-semibold">{readiness.overall}<span className="text-xl font-normal text-muted-foreground">/100</span></div>
        <div className="mt-3 space-y-2 text-sm">
          <div><div className="flex justify-between"><span>DSA</span><span>{readiness.dsa}</span></div><Progress value={readiness.dsa} /></div>
          <div><div className="flex justify-between"><span>Aptitude</span><span>{readiness.aptitude}</span></div><Progress value={readiness.aptitude} /></div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Mean of topic readiness; each topic blends solve rate, quiz accuracy, interview scores and goal pace.</p>
      </div>
      <div className="rounded-lg border p-4">
        <div className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">Focus next: your 5 weakest topics</div>
        <ol className="space-y-2">
          {focus.map((t) => (
            <li key={t.id}>
              <Link href={t.area === "dsa" ? `/dsa/${t.slug}` : "/aptitude"} className="block rounded-md p-1 hover:bg-muted/40">
                <div className="flex justify-between text-sm"><span>{t.name}</span><span className="text-muted-foreground">{t.readiness}%</span></div>
                <Progress value={t.readiness} /><div className="text-xs text-muted-foreground">{t.reason}</div>
              </Link>
            </li>
          ))}
        </ol>
      </div>
      <Tile label="Practice streak" value={<>{d.streak.current} <span className="text-base font-normal text-muted-foreground">days</span></>} sub={`longest ${d.streak.longest} · ${d.streak.doneToday ? "done today ✓" : "nothing yet today"}`} />
      <div className="rounded-lg border p-4">
        <div className="flex items-center justify-between"><span className="text-xs uppercase tracking-wide text-muted-foreground">Today&apos;s plan</span><Link href="/goals" className="text-xs underline">open planner</Link></div>
        <div className="text-3xl font-semibold">{tasksDone}/{tasks?.length ?? 0}<span className="ml-1 text-base font-normal text-muted-foreground">done</span></div>
        <ul className="mt-1 text-sm text-muted-foreground">{tasks?.slice(0, 3).map((t, i) => <li key={i} className={t.done ? "line-through" : ""}>{t.title}</li>)}</ul>
      </div>
    </div>
  );

  const codingGroup = (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <Tile label="Problems solved" value={coding.solved + coding.logged} sub={`${coding.solved} built-in · ${coding.logged} logged elsewhere`} />
        <Tile label="Acceptance rate" value={`${coding.acceptance}%`} sub={`${coding.submissions} submissions`} />
        <Tile label="Top language" value={<span className="capitalize">{coding.languages[0]?.name ?? "—"}</span>} sub={coding.languages.slice(0, 3).map((l) => `${l.name} ${l.n}`).join(" · ")} />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <ChartCard title="Submissions, last 14 days" table={{ head: ["Day", "Accepted", "Not accepted"], rows: dailySubmissions(d.ds).map((x) => [x.day, x.accepted, x.other]) }}><SubmissionsChart data={dailySubmissions(d.ds)} /></ChartCard>
        <ChartCard title="Topic-wise progress (% of roadmap solved)" table={{ head: ["Topic", "Solved", "Total"], rows: coding.byTopic.map((t) => [t.name, t.solved, t.total]) }}><HBars data={coding.byTopic} xKey="name" yKey="pct" name="Solved %" /></ChartCard>
      </div>
    </div>
  );

  const trends = (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Mock interviews" value={interviews.count} sub={interviews.count ? `average ${interviews.average}/5` : "none completed yet"} />
        {areas.map((a) => <Tile key={a.label} label={`${a.label} aptitude`} value={a.attempts ? `${a.accuracy}%` : "—"} sub={a.attempts ? `${a.attempts} ${a.attempts === 1 ? "quiz" : "quizzes"} · avg ${a.avgTime}s` : "not attempted"} />)}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <ChartCard title="Aptitude accuracy over time (%)" note="one point per day (average of that day's quizzes)" table={{ head: ["Day", "Accuracy %"], rows: quiz.map((q) => [q.day, q.accuracy]) }}>{quiz.length ? <TrendLine data={quiz} yKey="accuracy" name="Accuracy %" domain={[0, 100]} /> : <p className="py-8 text-center text-sm text-muted-foreground">No quizzes yet.</p>}</ChartCard>
        <ChartCard title="Interview score over time (avg of 5 criteria, 1-5)" table={{ head: ["Day", "Score"], rows: interviews.trend.map((q) => [q.day, q.score]) }}>{interviews.trend.length ? <TrendLine data={interviews.trend} yKey="score" name="Score" color="orange" domain={[0, 5]} /> : <p className="py-8 text-center text-sm text-muted-foreground">No scored interviews yet.</p>}</ChartCard>
        <ChartCard title="Interview rubric profile" note="average per criterion across your interviews" table={{ head: ["Criterion", "Average"], rows: interviews.radar.map((r) => [r.label, r.value]) }}>{interviews.count ? <RubricRadar data={interviews.radar} /> : <p className="py-8 text-center text-sm text-muted-foreground">Complete a mock interview to see your profile.</p>}</ChartCard>
        {ext?.length
          ? <ChartCard title={`Interviewer feedback: 10 categories (avg of ${ext.length} ${ext.length === 1 ? "response" : "responses"}, 1-5)`} note="from feedback links in your interview log" table={{ head: ["Category", "Average"], rows: extAvg.map((x) => [x.label, x.value]) }}><HBars data={extAvg} xKey="label" yKey="value" name="Average" max={5} labelWidth={170} /></ChartCard>
          : <div className="rounded-lg border p-4"><h3 className="text-sm font-medium">Interviewer feedback</h3><p className="mt-1 text-sm text-muted-foreground">Share a feedback link with an interviewer after a real or practice interview to see 10-category ratings here.</p><Link href="/interviews/experiences" className="mt-2 inline-block text-sm text-primary underline">Open interview log</Link></div>}
        <div className="rounded-lg border p-4"><h3 className="text-sm font-medium">Aptitude by area</h3>
          <table className="mt-2 w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th>Area</th><th>Quizzes</th><th>Accuracy</th><th>Avg time</th></tr></thead>
            <tbody>{areas.map((a) => <tr key={a.label}><td>{a.label}</td><td>{a.attempts}</td><td>{a.attempts ? `${a.accuracy}%` : "—"}</td><td>{a.attempts ? `${a.avgTime}s` : "—"}</td></tr>)}</tbody></table></div>
      </div>
    </div>
  );

  const peerGroup = others.length ? (
    <ChartCard title={`Where you stand among ${others.length} other students`} note="Percentile = share of the cohort you are ahead of. Anonymous aggregates only."
      >
      <HBars data={peer.map((p) => ({ metric: `${p.label}: you ${p.you}${p.unit} vs avg ${p.avg}${p.unit}`, percentile: p.pct ?? 0 }))} xKey="metric" yKey="percentile" name="Percentile (higher = ahead of more students)" labelWidth={250} />
      <table className="mt-2 w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th>Metric</th><th>You</th><th>Cohort avg</th></tr></thead>
        <tbody>{peer.map((p) => <tr key={p.label}><td>{p.label}</td><td>{p.you}{p.unit}</td><td>{p.avg}{p.unit}</td></tr>)}</tbody></table>
    </ChartCard>
  ) : <p className="text-sm text-muted-foreground">No other students yet.</p>;

  return (
    <div className="max-w-5xl space-y-4">
      <div><h1 className="text-2xl font-semibold">Welcome back{me?.full_name ? `, ${me.full_name.split(" ")[0]}` : ""}</h1><p className="text-sm text-muted-foreground">Your readiness score, what to practise next, and how you are trending. Start with “Focus next”.</p></div>
      <WidgetToggles groups={[
        { id: "overview", label: "Overview", node: overview }, { id: "coding", label: "Coding analytics", node: codingGroup },
        { id: "trends", label: "Interview & aptitude trends", node: trends }, { id: "peers", label: "Peer comparison", node: peerGroup },
      ]} />
    </div>
  );
}
