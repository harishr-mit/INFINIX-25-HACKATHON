// Pure: goal progress and planner generation from activity rows. No imports.
export type Goal = { id: number; kind: string; title: string; metric: string | null; topic_id: number | null; target_value: number | null; due_date: string | null; done: boolean; created_at: string };
export type Activity = {
  problems: { id: number; topic_id: number | null }[];
  submissions: { problem_id: number; status: string; created_at: string }[];
  manual: { topic_id: number | null; solved_at: string }[];
  attempts: { topic_id: number | null; score: number; total: number; created_at: string }[];
  interviews: { status: string; at: string }[]; // interviews taken as a student
};

export function progress(g: Goal, a: Activity) {
  const since = new Date(g.created_at).getTime();
  const after = (t: string) => new Date(t).getTime() >= since;
  const target = Number(g.target_value) || 0;
  let current = 0, unit = "";
  if (g.metric === "problems_solved") {
    const topicOf = new Map(a.problems.map((p) => [p.id, p.topic_id]));
    const solved = new Set(a.submissions.filter((s) => s.status === "accepted" && after(s.created_at) && (!g.topic_id || topicOf.get(s.problem_id) === g.topic_id)).map((s) => s.problem_id));
    current = solved.size + a.manual.filter((m) => after(m.solved_at) && (!g.topic_id || m.topic_id === g.topic_id)).length;
    unit = "problems";
  } else if (g.metric === "quiz_accuracy") {
    const at = a.attempts.filter((x) => after(x.created_at) && (!g.topic_id || x.topic_id === g.topic_id));
    const total = at.reduce((s, x) => s + x.total, 0);
    current = total ? Math.round((at.reduce((s, x) => s + x.score, 0) / total) * 100) : 0;
    unit = "%";
  } else if (g.metric === "interviews_done") {
    current = a.interviews.filter((i) => i.status === "completed" && after(i.at)).length;
    unit = "interviews";
  }
  return { current, target, unit, pct: target ? Math.min(100, Math.round((current / target) * 100)) : 0 };
}

/** Tasks for today from active target goals. Without a due date the goal is spread over 7 days. */
export function planTasks(goals: Goal[], a: Activity, topicName: (id: number | null) => string, today = new Date()) {
  const out: { title: string; goal_id: number }[] = [];
  for (const g of goals) {
    if (g.kind !== "target" || g.done || !g.metric) continue;
    const p = progress(g, a);
    const remaining = p.target - p.current;
    if (remaining <= 0) continue;
    const left = g.due_date ? Math.max(1, Math.ceil((new Date(g.due_date + "T23:59:59").getTime() - today.getTime()) / 86400000)) : 7;
    const t = g.topic_id ? ` in ${topicName(g.topic_id)}` : "";
    if (g.metric === "problems_solved") out.push({ goal_id: g.id, title: `Solve ${Math.ceil(remaining / left)} ${Math.ceil(remaining / left) === 1 ? "problem" : "problems"}${t} (goal: ${g.title})` });
    else if (g.metric === "quiz_accuracy") out.push({ goal_id: g.id, title: `Take an aptitude quiz${t} aiming for ${p.target}%+ (goal: ${g.title})` });
    else out.push({ goal_id: g.id, title: `Book or complete a mock interview (goal: ${g.title})` });
  }
  return out;
}

/** Goal pace per topic (0-100): progress vs the share of the goal period already elapsed. >=100 means on or ahead of schedule.
 *  Only target goals with a topic and a due date count; several goals on one topic are averaged. */
export function goalPace(goals: Goal[], a: Activity, now = new Date()) {
  const acc = new Map<number, number[]>();
  for (const g of goals) {
    if (g.kind !== "target" || !g.topic_id || !g.due_date || !g.metric) continue;
    const start = new Date(g.created_at).getTime(), end = new Date(g.due_date + "T23:59:59").getTime();
    const elapsed = Math.min(1, Math.max(0.05, (now.getTime() - start) / Math.max(end - start, 1)));
    const pace = Math.min(100, (progress(g, a).pct / (elapsed * 100)) * 100);
    acc.set(g.topic_id, [...(acc.get(g.topic_id) ?? []), pace]);
  }
  return new Map([...acc].map(([k, v]) => [k, v.reduce((x, y) => x + y, 0) / v.length]));
}
