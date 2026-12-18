import { createClient } from "@/lib/supabase/server";
import { loadActivity } from "@/lib/analytics/load";
import { progress, type Goal } from "@/lib/analytics/goals";
import { dayKey, lastDays, streaks } from "@/lib/analytics/streak";
import { SubmitBtn } from "@/components/submit-btn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { EditBox } from "@/components/edit-box";
import { ConfirmForm } from "@/components/confirm-form";
import { Board, type Card, type Status } from "./board";
import { DueBadge, PRIORITIES, PrioBadge, prioRank } from "./badges";
import { addGoal, addTask, deleteGoal, deleteTask, generatePlan, toggleTask, updateGoal, updateTask } from "./actions";

const sel = "rounded-md border bg-background px-2 py-2 text-sm";
const PrioSelect = ({ value = "medium" }: { value?: string | null }) => (
  <select name="priority" className={sel} defaultValue={value ?? "medium"} aria-label="Priority">{PRIORITIES.map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)} priority</option>)}</select>
);
const METRIC: Record<string, string> = { problems_solved: "Problems solved", quiz_accuracy: "Quiz accuracy (%)", interviews_done: "Mock interviews done" };

function Check({ action, id, done, label }: { action: (fd: FormData) => Promise<void>; id: number; done: boolean; label: string }) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} /><input type="hidden" name="done" value={String(done)} />
      <SubmitBtn type="submit" className={`flex items-center gap-2 text-left text-sm ${done ? "text-muted-foreground line-through" : ""}`}>
        <span className={`grid size-4 place-items-center rounded border ${done ? "border-green-500 bg-green-500 text-black" : ""}`}>{done ? "✓" : ""}</span>{label}
      </SubmitBtn>
    </form>
  );
}
const Del = ({ action, id }: { action: (fd: FormData) => Promise<void>; id: number }) => (
  <ConfirmForm action={action} message="Delete this? This cannot be undone."><input type="hidden" name="id" value={id} /><SubmitBtn className="grid size-8 place-items-center rounded-md text-sm text-muted-foreground hover:bg-red-500/15 hover:text-red-400" aria-label="delete" title="Delete">✕</SubmitBtn></ConfirmForm>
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
  const cards: Card[] = [...(goals ?? [])].sort((x, y) => prioRank(x.priority) - prioRank(y.priority)).map((g) => {
    if (g.kind === "todo") {
      const status: Status = g.status ?? (g.done ? "done" : "todo"); // status is null/absent before the goal_status migration
      return { id: g.id, status, movable: true, node: (
        <div className="space-y-1">
          <div className="flex items-start justify-between gap-1"><span className={status === "done" ? "text-muted-foreground line-through" : ""}>{g.title}</span><Del action={deleteGoal} id={g.id} /></div>
          <div className="flex flex-wrap gap-1"><PrioBadge p={g.priority} /><DueBadge due={g.due_date} today={today} finished={status === "done"} /></div>
          <EditBox><form action={updateGoal} className="grid gap-2"><input type="hidden" name="id" value={g.id} /><Input name="title" defaultValue={g.title} required /><Input name="due_date" type="date" defaultValue={g.due_date ?? ""} /><PrioSelect value={g.priority} /><Button type="submit" size="sm">Save</Button></form></EditBox>
        </div>) };
    }
    const p = progress(g as Goal, a.activity);
    const status: Status = p.pct >= 100 ? "done" : p.current > 0 ? "doing" : "todo";
    return { id: g.id, status, movable: false, node: (
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-1"><span className="font-medium">{g.title}</span><Del action={deleteGoal} id={g.id} /></div>
        <div className="flex flex-wrap gap-1"><PrioBadge p={g.priority} /><DueBadge due={g.due_date} today={today} finished={status === "done"} /></div>
        <Progress value={p.pct} />
        <div className="text-xs text-muted-foreground">{p.unit === "%" ? `${p.current}% of ${p.target}% target` : `${p.current}/${p.target} ${p.unit}`}{g.topic_id ? ` · ${a.topicName(g.topic_id)}` : ""}</div>
        <EditBox>
          <form action={updateGoal} className="grid gap-2"><input type="hidden" name="id" value={g.id} />
            <Input name="title" defaultValue={g.title} required />
            <select name="metric" className={sel} defaultValue={g.metric}>{Object.entries(METRIC).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <Input name="target_value" type="number" min="1" defaultValue={g.target_value} required />
            <select name="topic_id" className={sel} defaultValue={g.topic_id ?? ""}><option value="">Any topic</option>{topics?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
            <Input name="due_date" type="date" defaultValue={g.due_date ?? ""} />
            <PrioSelect value={g.priority} />
            <Button type="submit" size="sm">Save</Button>
          </form>
        </EditBox>
      </div>) };
  });

  return (
    <div className="max-w-5xl space-y-8">
      <div><h1 className="text-2xl font-semibold">Goals &amp; planner</h1><p className="text-sm text-muted-foreground">Plan today, set measurable goals (they track your progress automatically) and keep a checklist.</p></div>

      <section className="rounded-lg border p-4">
        <div className="flex items-end gap-6">
          <div><div className="text-4xl font-semibold">{st.current}<span className="ml-1 text-base font-normal text-muted-foreground">day streak</span></div>
            <div className="text-sm text-muted-foreground">longest {st.longest} · {st.doneToday ? "done for today ✓" : "no activity yet today"}</div></div>
          <div className="ml-auto flex gap-1" title="last 14 days">
            {strip.map((d) => <span key={d} title={d} className={`size-4 rounded-sm ${st.days.has(d) ? "bg-green-500" : "bg-muted"}`} />)}
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Any submission, logged solve, quiz or completed interview counts as a practice day.</p>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium">Today&apos;s plan <span className="text-sm font-normal text-muted-foreground">{tasks?.filter((t) => t.done).length ?? 0}/{tasks?.length ?? 0} done</span></h2>
          <form action={generatePlan}><Button type="submit" variant="outline" size="sm">Generate from my goals</Button></form>
        </div>
        <ul className="space-y-2">
          {tasks?.map((t) => (
            <li key={t.id} className="rounded-md border p-2">
              <div className="flex items-center justify-between"><Check action={toggleTask} id={t.id} done={t.done} label={t.title} /><Del action={deleteTask} id={t.id} /></div>
              <EditBox><form action={updateTask} className="flex gap-2"><input type="hidden" name="id" value={t.id} /><Input name="title" defaultValue={t.title} required /><Button type="submit" size="sm">Save</Button></form></EditBox>
            </li>
          ))}
          {!tasks?.length && <li className="text-sm text-muted-foreground">Nothing planned for today. Generate tasks from your goals or add your own.</li>}
        </ul>
        <form action={addTask} className="flex gap-2"><Input name="title" placeholder="Add a task for today" required /><Button type="submit">Add</Button></form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Board <span className="text-sm font-normal text-muted-foreground">drag to-dos between columns; measurable goals move by themselves as you make progress</span></h2>
        <Board cards={cards} />
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        <form action={addGoal} className="grid content-start gap-3 rounded-lg border p-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><h3 className="font-medium">New measurable goal</h3><p className="text-xs text-muted-foreground">Tracked automatically from your solves, quizzes and interviews.</p></div>
          <input type="hidden" name="kind" value="target" />
          <label className="grid gap-1 text-xs text-muted-foreground sm:col-span-2">Goal<Input name="title" placeholder="e.g. Solve 20 array problems" required /></label>
          <label className="grid gap-1 text-xs text-muted-foreground">Measure<select name="metric" className={sel} defaultValue="problems_solved">{Object.entries(METRIC).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="grid gap-1 text-xs text-muted-foreground">Target<Input name="target_value" type="number" min="1" placeholder="e.g. 20" required /></label>
          <label className="grid gap-1 text-xs text-muted-foreground">Topic<select name="topic_id" className={sel}><option value="">Any topic</option>{topics?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
          <label className="grid gap-1 text-xs text-muted-foreground">Due date<Input name="due_date" type="date" /></label>
          <label className="grid gap-1 text-xs text-muted-foreground">Priority<PrioSelect /></label>
          <Button type="submit" className="self-end">Add goal</Button>
        </form>
        <form action={addGoal} className="grid content-start gap-3 rounded-lg border p-4">
          <div><h3 className="font-medium">New to-do</h3><p className="text-xs text-muted-foreground">A one-off task you tick off yourself; drag it across the board.</p></div>
          <input type="hidden" name="kind" value="todo" />
          <label className="grid gap-1 text-xs text-muted-foreground">To-do<Input name="title" placeholder="e.g. Update resume" required /></label>
          <label className="grid gap-1 text-xs text-muted-foreground">Due date<Input name="due_date" type="date" /></label>
          <label className="grid gap-1 text-xs text-muted-foreground">Priority<PrioSelect /></label>
          <Button type="submit">Add to-do</Button>
        </form>
      </section>
    </div>
  );
}
