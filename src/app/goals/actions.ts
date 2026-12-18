"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { loadActivity } from "@/lib/analytics/load";
import { planTasks, type Goal } from "@/lib/analytics/goals";
import { dayKey } from "@/lib/analytics/streak";

async function me() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) throw new Error("unauthorized");
  return { sb, user };
}
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const done = () => revalidatePath("/goals");
const prio = (fd: FormData) => (["low", "medium", "high"].includes(str(fd, "priority")) ? str(fd, "priority") : "medium");

export async function addGoal(fd: FormData) {
  const { sb, user } = await me();
  const title = str(fd, "title"), kind = str(fd, "kind") === "todo" ? "todo" : "target";
  if (!title) return;
  const metric = kind === "target" ? str(fd, "metric") : "";
  if (kind === "target" && !["problems_solved", "quiz_accuracy", "interviews_done"].includes(metric)) return;
  const target = Number(fd.get("target_value"));
  if (kind === "target" && !(target > 0)) return;
  const row = {
    user_id: user.id, kind, title: title.slice(0, 200), metric: metric || null, target_value: kind === "target" ? target : null,
    topic_id: kind === "target" && fd.get("topic_id") ? Number(fd.get("topic_id")) : null, due_date: str(fd, "due_date") || null,
  };
  const { error } = await sb.from("goals").insert({ ...row, priority: prio(fd) });
  if (error) await sb.from("goals").insert(row); // shortcut: priority column missing (migration not run), so the goal is saved without it
  done();
}
export async function updateGoal(fd: FormData) {
  const { sb } = await me();
  const id = Number(fd.get("id")), title = str(fd, "title");
  const { data: g } = await sb.from("goals").select("kind").eq("id", id).single();
  if (!g || !title) return;
  const patch: Record<string, unknown> = { title: title.slice(0, 200), due_date: str(fd, "due_date") || null };
  if (g.kind === "target") {
    const metric = str(fd, "metric"), target = Number(fd.get("target_value"));
    if (!["problems_solved", "quiz_accuracy", "interviews_done"].includes(metric) || !(target > 0)) return;
    Object.assign(patch, { metric, target_value: target, topic_id: fd.get("topic_id") ? Number(fd.get("topic_id")) : null });
  }
  const { error } = await sb.from("goals").update({ ...patch, priority: prio(fd) }).eq("id", id);
  if (error) await sb.from("goals").update(patch).eq("id", id); // same fallback as addGoal
  done();
}
export async function updateTask(fd: FormData) {
  const { sb } = await me();
  const title = str(fd, "title");
  if (title) await sb.from("planner_tasks").update({ title: title.slice(0, 200) }).eq("id", Number(fd.get("id")));
  done();
}
export async function toggleGoal(fd: FormData) {
  const { sb } = await me();
  await sb.from("goals").update({ done: fd.get("done") !== "true" }).eq("id", Number(fd.get("id")));
  done();
}
/** Kanban move. Only to-dos are draggable: measurable goals sit in a column based on their tracked progress. */
export async function moveGoal(id: number, status: string) {
  if (!["todo", "doing", "done"].includes(status)) return;
  const { sb } = await me();
  const { data: g } = await sb.from("goals").select("kind").eq("id", id).single();
  if (g?.kind !== "todo") return;
  const { error } = await sb.from("goals").update({ status, done: status === "done" }).eq("id", id);
  if (error) await sb.from("goals").update({ done: status === "done" }).eq("id", id); // shortcut: status column missing (migration not run), so "In progress" collapses into To do
  done();
}
export async function deleteGoal(fd: FormData) {
  const { sb } = await me();
  await sb.from("goals").delete().eq("id", Number(fd.get("id")));
  done();
}

export async function addTask(fd: FormData) {
  const { sb, user } = await me();
  const title = str(fd, "title");
  if (!title) return;
  await sb.from("planner_tasks").insert({ user_id: user.id, date: dayKey(new Date()), title: title.slice(0, 200) });
  done();
}
export async function toggleTask(fd: FormData) {
  const { sb } = await me();
  await sb.from("planner_tasks").update({ done: fd.get("done") !== "true" }).eq("id", Number(fd.get("id")));
  done();
}
export async function deleteTask(fd: FormData) {
  const { sb } = await me();
  await sb.from("planner_tasks").delete().eq("id", Number(fd.get("id")));
  done();
}

/** Adds today's tasks from active target goals; skips goals that already have a task today (safe to press twice). */
export async function generatePlan() {
  const { sb, user } = await me();
  const today = dayKey(new Date());
  const [{ data: goals }, { data: existing }, a] = await Promise.all([
    sb.from("goals").select("*").eq("user_id", user.id).eq("kind", "target"), // done is filtered in planTasks: rows inserted without it hold NULL, not false
    sb.from("planner_tasks").select("goal_id").eq("user_id", user.id).eq("date", today).not("goal_id", "is", null),
    loadActivity(sb, user.id),
  ]);
  const have = new Set((existing ?? []).map((e) => e.goal_id));
  const rows = planTasks((goals ?? []) as Goal[], a.activity, a.topicName).filter((t) => !have.has(t.goal_id)).map((t) => ({ ...t, user_id: user.id, date: today }));
  if (rows.length) await sb.from("planner_tasks").insert(rows);
  done();
}
