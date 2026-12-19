import { createClient } from "@/lib/supabase/server";
import { loadActivity } from "@/lib/analytics/load";
import { progress, type Goal } from "@/lib/analytics/goals";
import { dayKey, lastDays, streaks } from "@/lib/analytics/streak";
import { SubmitBtn } from "@/components/submit-btn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BentoCard, BentoGrid, PageShell, Ring, SectionHeader, StatCard } from "@/components/kit";
import { Donut } from "@/components/charts";
import { CalendarClock, Flame, Gauge, Target } from "lucide-react";
import { EditBox } from "@/components/edit-box";
import { ConfirmForm } from "@/components/confirm-form";
import { Board, type Card, type Status } from "./board";
import { DueBadge, PRIORITIES, PrioBadge, prioRank } from "./badges";
import { addGoal, addTask, deleteGoal, deleteTask, generatePlan, toggleTask, updateGoal, updateTask } from "./actions";

const sel = "h-9 rounded-md border bg-background px-2 text-sm";
const Lbl = ({ t, children, className = "" }: { t: string; children: React.ReactNode; className?: string }) => <label className={`grid gap-1 text-xs text-muted-foreground ${className}`}>{t}{children}</label>;
const PrioSelect = ({ value = "medium" }: { value?: string | null }) => (
  <select name="priority" className={sel} defaultValue={value ?? "medium"} aria-label="Priority">{PRIORITIES.map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)} priority</option>)}</select>
);
const METRIC: Record<string, string> = { problems_solved: "Problems solved", quiz_accuracy: "Quiz accuracy (%)", interviews_done: "Mock interviews done" };

function Check({ action, id, done, label }: { action: (fd: FormData) => Promise<void>; id: number; done: boolean; label: string }) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} /><input type="hidden" name="done" value={String(done)} />
      <SubmitBtn type="submit" className={`flex items-center gap-2 text-left text-sm ${done ? "text-muted-foreground line-through" : ""}`}>
        <span className={`grid size-4 place-items-center rounded border ${done ? "border-success bg-success text-black" : ""}`}>{done ? "✓" : ""}</span>{label}
      </SubmitBtn>
    </form>
  );
}
const Del = ({ action, id }: { action: (fd: FormData) => Promise<void>; id: number }) => (
  <ConfirmForm action={action} message="Delete this? This cannot be undone."><input type="hidden" name="id" value={id} /><SubmitBtn className="grid size-8 place-items-center rounded-md text-sm text-muted-foreground hover:bg-destructive/15 hover:text-destructive" aria-label="delete" title="Delete">✕</SubmitBtn></ConfirmForm>
);

export default async function Goals() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const today = dayKey(new Date());
  const [{ data: goals }, { data: tasks }, a, { data: topics }] = await Promise.all([
    sb.from("goals").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }),
    sb.from("planner_tasks").select("*").eq("user_id", user!.id).eq("date", today).order("id"),
    loadActivity(sb, user!.id),
    sb.from("topics").select("id, name, area").order("sort"),
  ]);
  const st = streaks(a.activityDates);
  const strip = lastDays(14);
  const stat = { total: 0, done: 0, onTrack: 0, behind: 0, week: 0 };
  const nowMs = new Date().getTime();
  const weekEnd = dayKey(new Date(nowMs + 7 * 86400000));
  const prios = new Set((goals ?? []).map((g) => g.priority ?? "medium"));
  const showPrio = prios.size > 1; // a label that never varies is noise
  // on track = progress at least matches the share of the goal period already gone; no due date = on track
  function tally(g: { due_date: string | null; created_at: string }, status: Status, pct: number) {
    stat.total++;
    if (status === "done") { stat.done++; return; }
    const late = !!g.due_date && g.due_date < today;
    const span = g.due_date ? Date.parse(g.due_date) - Date.parse(g.created_at) : 0;
    const elapsed = span > 0 ? Math.min(1, (nowMs - Date.parse(g.created_at)) / span) * 100 : 0;
    if (late || pct < elapsed) stat.behind++; else stat.onTrack++;
    if (g.due_date && g.due_date >= today && g.due_date <= weekEnd) stat.week++;
  }
  const cards: Card[] = [...(goals ?? [])].sort((x, y) => prioRank(x.priority) - prioRank(y.priority)).map((g) => {
    if (g.kind === "todo") {
      const status: Status = g.status ?? (g.done ? "done" : "todo"); // status is null/absent before the goal_status migration
      tally(g, status, status === "done" ? 100 : 0);
      return { id: g.id, status, movable: true, node: (
        <div className="space-y-1">
          <div className={status === "done" ? "text-muted-foreground line-through" : ""}>{g.title}</div>
          <div className="flex flex-wrap gap-1"><PrioBadge p={g.priority} show={showPrio} /><DueBadge due={g.due_date} today={today} finished={status === "done"} /></div>
          <div className="flex items-center justify-between gap-2 pt-1">
            <EditBox><form action={updateGoal} className="grid gap-2"><input type="hidden" name="id" value={g.id} />
              <Lbl t="To-do"><Input name="title" defaultValue={g.title} required /></Lbl>
              <Lbl t="Due date"><Input name="due_date" type="date" defaultValue={g.due_date ?? ""} /></Lbl>
              <Lbl t="Priority"><PrioSelect value={g.priority} /></Lbl>
              <Button type="submit" size="sm">Save</Button></form></EditBox>
            <Del action={deleteGoal} id={g.id} />
          </div>
        </div>) };
    }
    const p = progress(g as Goal, a.activity);
    const status: Status = p.pct >= 100 ? "done" : p.current > 0 ? "doing" : "todo";
    tally(g, status, p.pct);
    return { id: g.id, status, movable: false, node: (
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <Ring value={p.pct} size={48} stroke={5} color={status === "done" ? "success" : "brand"}><span className="text-[11px] font-semibold tabular-nums">{p.pct}%</span></Ring>
          <div className="min-w-0">
            <div className="font-medium leading-snug">{g.title}</div>
            <div className="text-xs text-muted-foreground">{p.unit === "%" ? `${p.current}% of ${p.target}% target` : `${p.current}/${p.target} ${p.unit}`}{g.topic_id ? ` · ${a.topicName(g.topic_id)}` : ""}</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-1"><PrioBadge p={g.priority} show={showPrio} /><DueBadge due={g.due_date} today={today} finished={status === "done"} /><span className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] text-muted-foreground" title="Measurable goals move between columns by themselves as you make progress">Auto-tracked</span></div>
        <div className="flex items-center justify-between gap-2 pt-1">
          <EditBox>
            <form action={updateGoal} className="grid gap-2"><input type="hidden" name="id" value={g.id} />
              <Lbl t="Goal"><Input name="title" defaultValue={g.title} required /></Lbl>
              <Lbl t="Measure"><select name="metric" className={sel} defaultValue={g.metric}>{Object.entries(METRIC).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Lbl>
              <Lbl t="Target"><Input name="target_value" type="number" min="1" defaultValue={g.target_value} required /></Lbl>
              <Lbl t="Topic"><select name="topic_id" className={sel} defaultValue={g.topic_id ?? ""}><option value="">Any topic</option>{topics?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Lbl>
              <Lbl t="Due date"><Input name="due_date" type="date" defaultValue={g.due_date ?? ""} /></Lbl>
              <Lbl t="Priority"><PrioSelect value={g.priority} /></Lbl>
              <Button type="submit" size="sm">Save</Button>
            </form>
          </EditBox>
          <Del action={deleteGoal} id={g.id} />
        </div>
      </div>) };
  });

  const rate = stat.total ? Math.round((stat.done / stat.total) * 100) : 0;
  const open = stat.total - stat.done;
  const trackPct = open ? Math.round((stat.onTrack / open) * 100) : 100;
  const planDone = tasks?.filter((t) => t.done).length ?? 0, planAll = tasks?.length ?? 0;

  return (
    <PageShell title="Goals and planner" subtitle="Plan today, set measurable goals (they track your progress automatically) and keep a checklist.">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Completion rate" value={rate} suffix="%" icon={Target} hint={`${stat.done} of ${stat.total} goals done`} />
        <StatCard label="On track" value={stat.onTrack} icon={Gauge} hint={stat.behind ? `${stat.behind} behind or overdue` : "Nothing behind"} />
        <StatCard label="Due this week" value={stat.week} icon={CalendarClock} hint={stat.week ? "Open goals with a deadline in 7 days" : "No deadlines coming up"} />
        <StatCard label="Day streak" value={st.current} icon={Flame} hint={`Longest ${st.longest} · ${st.doneToday ? "done for today" : "no activity yet today"}`} />
      </div>

      <BentoGrid>
        <BentoCard span={4} title="Progress rings">
          <div className="flex items-center justify-around gap-2">
            <div className="grid justify-items-center gap-1 text-center text-xs text-muted-foreground"><Ring value={rate} size={92} stroke={9} />Goals done</div>
            <div className="grid justify-items-center gap-1 text-center text-xs text-muted-foreground"><Ring value={trackPct} size={92} stroke={9} color={trackPct >= 70 ? "success" : "warning"} />On track</div>
            <div className="grid justify-items-center gap-1 text-center text-xs text-muted-foreground"><Ring value={planAll ? (planDone / planAll) * 100 : 0} size={92} stroke={9} color="success"><span className="text-lg font-semibold tabular-nums">{planDone}/{planAll}</span></Ring>Today</div>
          </div>
        </BentoCard>
        <BentoCard span={4} title="Goals by status">
          {stat.total ? <Donut height={150} data={[{ name: "To do", value: cards.filter((c) => c.status === "todo").length }, { name: "In progress", value: cards.filter((c) => c.status === "doing").length }, { name: "Done", value: stat.done }].filter((d) => d.value)} /> : <p className="py-8 text-center text-sm text-muted-foreground">Add a goal to see the split.</p>}
        </BentoCard>
        <BentoCard span={4} title="Last 14 days">
          <div className="flex gap-1" title="last 14 days">{strip.map((d) => <span key={d} title={d} className="h-9 flex-1 rounded-md" style={{ background: st.days.has(d) ? "var(--brand-gradient)" : "oklch(1 0 0 / 0.07)" }} />)}</div>
          <p className="mt-3 text-xs text-muted-foreground">Any submission, logged solve, quiz or completed interview counts as a practice day.</p>
        </BentoCard>
      </BentoGrid>

      <section className="space-y-3">
        <SectionHeader title="Today's plan" description={`${planDone} of ${planAll} done`} action={<form action={generatePlan}><Button type="submit" variant="outline" size="sm">Generate from my goals</Button></form>} />
        <ul className="space-y-2">
          {tasks?.map((t) => (
            <li key={t.id} className="glass p-3">
              <div className="flex items-center justify-between gap-2"><Check action={toggleTask} id={t.id} done={t.done} label={t.title} /><Del action={deleteTask} id={t.id} /></div>
              <div className="mt-1"><EditBox><form action={updateTask} className="flex gap-2"><input type="hidden" name="id" value={t.id} /><Input name="title" defaultValue={t.title} required aria-label="Task" /><Button type="submit" size="sm">Save</Button></form></EditBox></div>
            </li>
          ))}
          {!tasks?.length && <li className="text-sm text-muted-foreground">Nothing planned for today. Generate tasks from your goals or add your own.</li>}
        </ul>
        <form action={addTask} className="flex gap-2"><Input name="title" placeholder="Add a task for today" aria-label="New task" required /><Button type="submit">Add</Button></form>
      </section>

      <section className="space-y-3">
        <SectionHeader title="Board" description="Drag to-dos between columns. Measurable goals move by themselves as you make progress." />
        <Board cards={cards} />
      </section>

      <section className="space-y-3">
        <SectionHeader title="Add a goal or to-do" />
        <div className="grid gap-4 md:grid-cols-2">
          <form action={addGoal} className="glass grid content-start gap-3 p-5 sm:grid-cols-2">
            <div className="sm:col-span-2"><h3 className="font-medium">New measurable goal</h3><p className="text-xs text-muted-foreground">Tracked automatically from your solves, quizzes and interviews.</p></div>
            <input type="hidden" name="kind" value="target" />
            <Lbl t="Goal" className="sm:col-span-2"><Input name="title" placeholder="e.g. Solve 20 array problems" required /></Lbl>
            <Lbl t="Measure"><select name="metric" className={sel} defaultValue="problems_solved">{Object.entries(METRIC).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Lbl>
            <Lbl t="Target"><Input name="target_value" type="number" min="1" placeholder="e.g. 20" required /></Lbl>
            <Lbl t="Topic"><select name="topic_id" className={sel}><option value="">Any topic</option>{topics?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Lbl>
            <Lbl t="Due date"><Input name="due_date" type="date" /></Lbl>
            <Lbl t="Priority"><PrioSelect /></Lbl>
            <Button type="submit" className="self-end">Add goal</Button>
          </form>
          <form action={addGoal} className="glass grid content-start gap-3 p-5">
            <div><h3 className="font-medium">New to-do</h3><p className="text-xs text-muted-foreground">A one-off task you tick off yourself. Drag it across the board.</p></div>
            <input type="hidden" name="kind" value="todo" />
            <Lbl t="To-do"><Input name="title" placeholder="e.g. Update resume" required /></Lbl>
            <Lbl t="Due date"><Input name="due_date" type="date" /></Lbl>
            <Lbl t="Priority"><PrioSelect /></Lbl>
            <Button type="submit">Add to-do</Button>
          </form>
        </div>
      </section>
    </PageShell>
  );
}
