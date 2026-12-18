import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Quiz } from "./quiz";

export default async function QuizPage({ params }: { params: Promise<{ quiz: string }> }) {
  const { quiz } = await params;
  const id = Number(quiz);
  if (!Number.isInteger(id)) notFound();
  const sb = await createClient();
  const { data: q } = await sb.from("quizzes").select("id, title, time_limit_s, questions").eq("id", id).single();
  if (!q) notFound();
  return (
    <div className="max-w-2xl space-y-4">
      <Link href="/aptitude" className="text-sm text-muted-foreground hover:underline">← Aptitude</Link>
      <Quiz id={q.id} title={q.title} limit={q.time_limit_s} questions={q.questions as { q: string; options: string[] }[]} />
    </div>
  );
}
