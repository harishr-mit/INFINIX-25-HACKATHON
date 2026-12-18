"use server";
import { createAdmin, createClient } from "@/lib/supabase/server";

export type QuizResult = { score: number; total: number; taken: number; key: number[] };

// Scores on the server: answer_key is never readable by the client before this runs.
export async function submitQuiz(quizId: number, answers: (number | null)[], takenSeconds: number): Promise<QuizResult> {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) throw new Error("unauthorized");
  const admin = createAdmin();
  const { data: quiz } = await admin.from("quizzes").select("answer_key, time_limit_s").eq("id", quizId).single();
  if (!quiz) throw new Error("no such quiz");
  const key = quiz.answer_key as number[];
  if (!Array.isArray(answers) || answers.length !== key.length) throw new Error("bad answers");
  const score = key.reduce((s, k, i) => s + (answers[i] === k ? 1 : 0), 0);
  // shortcut: time is client-reported (clamped to the limit); fine for practice, move the start time server-side for graded use
  const taken = Math.min(Math.max(Math.round(Number(takenSeconds) || 0), 0), quiz.time_limit_s);
  const { error } = await admin.from("quiz_attempts").insert({ user_id: user.id, quiz_id: quizId, score, total: key.length, time_taken_s: taken });
  if (error) throw new Error(error.message);
  return { score, total: key.length, taken, key };
}
