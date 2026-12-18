import type { SupabaseClient } from "@supabase/supabase-js";
import type { Activity } from "./goals";

/** Everything the analytics functions need for one user, via the user's own (RLS) client. */
export async function loadActivity(sb: SupabaseClient, userId: string) {
  const [problems, subs, manual, attempts, quizzes, interviews, topics] = await Promise.all([
    sb.from("problems").select("id, topic_id"),
    sb.from("submissions").select("problem_id, status, language, created_at").eq("user_id", userId),
    sb.from("manual_solves").select("topic_id, solved_at").eq("user_id", userId),
    sb.from("quiz_attempts").select("quiz_id, score, total, created_at").eq("user_id", userId),
    sb.from("quizzes").select("id, topic_id"),
    sb.from("interview_requests").select("status, scheduled_at, created_at").eq("student_id", userId),
    sb.from("topics").select("id, name"),
  ]);
  const quizTopic = new Map((quizzes.data ?? []).map((q) => [q.id as number, q.topic_id as number | null]));
  const activity: Activity = {
    problems: problems.data ?? [],
    submissions: subs.data ?? [],
    manual: manual.data ?? [],
    attempts: (attempts.data ?? []).map((a) => ({ ...a, topic_id: quizTopic.get(a.quiz_id) ?? null })),
    interviews: (interviews.data ?? []).map((i) => ({ status: i.status, at: i.scheduled_at ?? i.created_at })),
  };
  const topicName = (id: number | null) => topics.data?.find((t) => t.id === id)?.name ?? "";
  // any practice counts toward the streak: a submission, a logged solve, a quiz, a completed interview
  const activityDates = [
    ...activity.submissions.map((s) => s.created_at), ...activity.manual.map((m) => m.solved_at),
    ...activity.attempts.map((a) => a.created_at), ...activity.interviews.filter((i) => i.status === "completed").map((i) => i.at),
  ];
  return { activity, topics: topics.data ?? [], topicName, activityDates, submissions: subs.data ?? [], problems: problems.data ?? [] };
}

// ---------------------------------------------------------------------------------------------
// Dashboard / admin loaders. `loadRaw(sb, userId)` uses the caller's RLS client for one student;
// `loadRaw(admin)` (no userId) pulls every student for cohort views. shortcut: PostgREST caps a response at
// 1000 rows per table, fine for a demo cohort; page the queries before using this with a real cohort.
import { computeReadiness, type Dataset } from "./readiness";
import { goalPace, type Goal } from "./goals";
import { streaks } from "./streak";

export async function loadRaw(sb: SupabaseClient, userId?: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the generic query builder types recurse too deeply here
  const own = (q: any, col: string) => (userId ? q.eq(col, userId) : q);
  const [topics, problems, quizzes, subs, manual, attempts, ivs, goals, profiles] = await Promise.all([
    sb.from("topics").select("id, slug, name, area").order("sort"),
    sb.from("problems").select("id, topic_id, difficulty"),
    sb.from("quizzes").select("id, topic_id"),
    own(sb.from("submissions").select("user_id, problem_id, status, language, created_at"), "user_id"),
    own(sb.from("manual_solves").select("user_id, topic_id, difficulty, solved_at"), "user_id"),
    own(sb.from("quiz_attempts").select("user_id, quiz_id, score, total, time_taken_s, created_at"), "user_id"),
    own(sb.from("interview_requests").select("student_id, status, type, topics, scheduled_at, created_at, interview_scores(rubric)"), "student_id"),
    own(sb.from("goals").select("*"), "user_id"),
    userId ? Promise.resolve({ data: [] as never[] }) : sb.from("profiles").select("id, full_name, college, branch, year, role").eq("role", "student"),
  ]);
  return {
    topics: topics.data ?? [], problems: problems.data ?? [], quizTopic: new Map((quizzes.data ?? []).map((q) => [q.id as number, q.topic_id as number | null])),
    subs: (subs.data ?? []) as { user_id: string; problem_id: number; status: string; language: string; created_at: string }[],
    manual: (manual.data ?? []) as { user_id: string; topic_id: number | null; difficulty: string | null; solved_at: string }[],
    attempts: (attempts.data ?? []) as { user_id: string; quiz_id: number; score: number; total: number; time_taken_s: number; created_at: string }[],
    ivs: (ivs.data ?? []) as { student_id: string; status: string; type: string; topics: string[] | null; scheduled_at: string | null; created_at: string; interview_scores: unknown }[], goals: (goals.data ?? []) as (Goal & { user_id: string })[],
    profiles: (profiles.data ?? []) as { id: string; full_name: string; college: string | null; branch: string | null; year: number | null }[],
  };
}
type Raw = Awaited<ReturnType<typeof loadRaw>>;

export function forUser(raw: Raw, uid: string, now = new Date()) {
  const ds: Dataset = {
    topics: raw.topics, problems: raw.problems,
    submissions: raw.subs.filter((s) => s.user_id === uid),
    manual: raw.manual.filter((m) => m.user_id === uid),
    attempts: raw.attempts.filter((a) => a.user_id === uid).map((a) => ({ ...a, topic_id: raw.quizTopic.get(a.quiz_id) ?? null })),
    interviews: raw.ivs.filter((i) => i.student_id === uid).map((i) => {
      const sc = i.interview_scores as { rubric: Record<string, number> } | { rubric: Record<string, number> }[] | null;
      return { status: i.status, type: i.type, topics: i.topics ?? [], at: i.scheduled_at ?? i.created_at, rubric: (Array.isArray(sc) ? sc[0]?.rubric : sc?.rubric) ?? null };
    }),
  };
  const goals = raw.goals.filter((g) => g.user_id === uid);
  const activity = {
    problems: ds.problems, submissions: ds.submissions,
    manual: ds.manual, attempts: ds.attempts, interviews: ds.interviews.map((i) => ({ status: i.status, at: i.at })),
  };
  const dates = [...ds.submissions.map((s) => s.created_at), ...ds.manual.map((m) => m.solved_at), ...ds.attempts.map((a) => a.created_at), ...ds.interviews.filter((i) => i.status === "completed").map((i) => i.at)];
  const readiness = computeReadiness(ds, goalPace(goals, activity, now));
  const st = streaks(dates, now);
  const quizTotal = ds.attempts.reduce((s, a) => s + a.total, 0);
  const done = ds.interviews.filter((i) => i.status === "completed");
  return {
    ds, goals, activity, dates, readiness, streak: st,
    metrics: {
      readiness: readiness.overall,
      solved: new Set(ds.submissions.filter((s) => s.status === "accepted").map((s) => s.problem_id)).size + ds.manual.length,
      quizAccuracy: quizTotal ? Math.round((ds.attempts.reduce((s, a) => s + a.score, 0) / quizTotal) * 100) : 0,
      streak: st.current,
      interviews: done.length,
    },
  };
}
