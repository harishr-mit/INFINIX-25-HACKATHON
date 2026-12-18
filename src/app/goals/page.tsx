import { createClient } from "@/lib/supabase/server";
import { loadActivity } from "@/lib/analytics/load";
import { progress, type Goal } from "@/lib/analytics/goals";
import { dayKey, lastDays, streaks } from "@/lib/analytics/streak";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { EditBox } from "@/components/edit-box";
import { ConfirmForm } from "@/components/confirm-form";
import { fmtDate } from "@/lib/format";
import { addGoal, addTask, deleteGoal, deleteTask, generatePlan, toggleGoal, toggleTask, updateGoal, updateTask } from "./actions";

const sel = "rounded-md border bg-background px-2 py-2 text-sm";
const METRIC: Record<string, string> = { problems_solved: "Problems solved", quiz_accuracy: "Quiz accuracy (%)", interviews_done: "Mock interviews done" };

function Check({ action, id, done, label }: { action: (fd: FormData) => Promise<void>; id: number; done: boolean; label: string }) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} /><input type="hidden" name="done" value={String(done)} />
      <button type="submit" className={`flex items-center gap-2 text-left text-sm ${done ? "text-muted-foreground line-through" : ""}`}>
        <span className={`grid size-4 place-items-center rounded border ${done ? "border-green-500 bg-green-500 text-black" : ""}`}>{done ? "✓" : ""}</span>{label}
      </button>
    </form>
  );
}
const Del = ({ action, id }: { action: (fd: FormData) => Promise<void>; id: number }) => (
  <ConfirmForm action={action} message="Delete this? This cannot be undone."><input type="hidden" name="id" value={id} /><button className="grid size-8 place-items-center rounded-md text-sm text-muted-foreground hover:bg-red-500/15 hover:text-red-400" aria-label="delete" title="Delete">✕</button></ConfirmForm>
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
  const targets = (goals ?? []).filter((g) => g.kind === "target");
  const todos = (goals ?? []).filter((g) => g.kind === "todo");

  return (
    <div className="max-w-3xl space-y-8">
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
        <h2 className="text-lg font-medium">Goals</h2>
        {targets.map((g) => {
          const p = progress(g as Goal, a.activity);
          return (
            <div key={g.id} className="space-y-2 rounded-lg border p-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{g.title}</span>
                <span className="flex items-center gap-3 text-muted-foreground">{p.current}/{p.target} {p.unit}{g.due_date ? ` · due ${fmtDate(g.due_date)}` : ""}{p.pct >= 100 ? " ✓" : ""}<Del action={deleteGoal} id={g.id} /></span>
              </div>
              <Progress value={p.pct} />
              <EditBox>
                <form action={updateGoal} className="grid gap-2 sm:grid-cols-2"><input type="hidden" name="id" value={g.id} />
                  <Input name="title" defaultValue={g.title} required className="sm:col-span-2" />
                  <select name="metric" className={sel} defaultValue={g.metric}>{Object.entries(METRIC).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                  <Input name="target_value" type="number" min="1" defaultValue={g.target_value} required />
                  <select name="topic_id" className={sel} defaultValue={g.topic_id ?? ""}><option value="">Any topic</option>{topics?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
                  <Input name="due_date" type="date" defaultValue={g.due_date ?? ""} />
                  <Button type="submit" size="sm" className="sm:col-span-2">Save</Button>
                </form>
              </EditBox>
              <div className="text-xs text-muted-foreground">{METRIC[g.metric]}{g.topic_id ? ` · ${a.topicName(g.topic_id)}` : ""} · tracked automatically since {fmtDate(g.created_at)}</div>
            </div>
          );
        })}
        <form action={addGoal} className="grid gap-2 rounded-lg border border-dashed p-3 sm:grid-cols-2">
          <input type="hidden" name="kind" value="target" />
          <Input name="title" placeholder="Goal, e.g. Solve 20 array problems" required className="sm:col-span-2" />
          <select name="metric" className={sel} defaultValue="problems_solved">{Object.entries(METRIC).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <Input name="target_value" type="number" min="1" placeholder="Target value" required />
          <select name="topic_id" className={sel}><option value="">Any topic</option>{topics?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
          <Input name="due_date" type="date" />
          <Button type="submit" className="sm:col-span-2">Add measurable goal</Button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">To-dos</h2>
        <ul className="space-y-2">
          {todos.map((g) => (
            <li key={g.id} className="rounded-md border p-2">
              <div className="flex items-center justify-between"><Check action={toggleGoal} id={g.id} done={g.done} label={g.title + (g.due_date ? ` (due ${fmtDate(g.due_date)})` : "")} /><Del action={deleteGoal} id={g.id} /></div>
              <EditBox><form action={updateGoal} className="flex gap-2"><input type="hidden" name="id" value={g.id} /><Input name="title" defaultValue={g.title} required /><Input name="due_date" type="date" defaultValue={g.due_date ?? ""} className="w-40" /><Button type="submit" size="sm">Save</Button></form></EditBox>
            </li>
          ))}
        </ul>
        <form action={addGoal} className="flex gap-2"><input type="hidden" name="kind" value="todo" /><Input name="title" placeholder="Free-text to-do, e.g. Update resume" required /><Input name="due_date" type="date" className="w-40" /><Button type="submit">Add</Button></form>
      </section>
    </div>
  );
}
