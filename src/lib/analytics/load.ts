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
