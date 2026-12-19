import Link from "next/link";
import { PageShell } from "@/components/kit";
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
    <PageShell>
      <Link href="/aptitude" className="text-sm text-muted-foreground hover:text-foreground">← Aptitude</Link>
      <Quiz id={q.id} title={q.title} limit={q.time_limit_s} questions={q.questions as { q: string; options: string[] }[]} />
    </PageShell>
  );
}
