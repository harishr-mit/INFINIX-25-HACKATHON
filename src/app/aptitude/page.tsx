import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";

const AREAS = [["quant", "Quantitative"], ["logical", "Logical reasoning"], ["verbal", "Verbal"]] as const;

export default async function Aptitude() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: topics }, { data: quizzes }, { data: attempts }] = await Promise.all([
    sb.from("topics").select("id, slug, name").eq("area", "aptitude").order("sort"),
    sb.from("quizzes").select("id, topic_id, title, kind, time_limit_s, questions"),
    sb.from("quiz_attempts").select("quiz_id, score, total, time_taken_s, created_at").eq("user_id", user!.id).order("created_at", { ascending: false }),
  ]);
  const stats = (quizId: number) => {
    const a = attempts?.filter((x) => x.quiz_id === quizId) ?? [];
    if (!a.length) return null;
    const acc = (x: (typeof a)[number]) => Math.round((x.score / x.total) * 100);
    return { n: a.length, best: Math.max(...a.map(acc)), last: acc(a[0]), avgTime: Math.round(a.reduce((s, x) => s + x.time_taken_s, 0) / a.length) };
  };
  const card = (q: NonNullable<typeof quizzes>[number], title: string) => {
    const s = stats(q.id);
    return (
      <Link key={q.id} href={`/aptitude/${q.id}`} className="block rounded-lg border p-4 hover:bg-muted/40">
        <div className="flex items-center justify-between">
          <span className="font-medium">{title}</span>
          <Badge variant="outline">{(q.questions as unknown[]).length} Qs · {Math.round(q.time_limit_s / 60)} min</Badge>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {s ? `${s.n} attempt${s.n > 1 ? "s" : ""} · best ${s.best}% · last ${s.last}% · avg ${s.avgTime}s` : "Not attempted yet"}
        </p>
      </Link>
    );
  };
  const mock = quizzes?.find((q) => q.kind === "mock");
  return (
    <div className="max-w-3xl space-y-6">
      <div><h1 className="text-2xl font-semibold">Aptitude quizzes</h1><p className="text-sm text-muted-foreground">Pick a quiz, press Start, and answer before the timer ends. Your accuracy per topic feeds your dashboard.</p></div>
      {mock && <section className="space-y-2"><h2 className="text-sm uppercase tracking-wide text-muted-foreground">Mock test</h2>{card(mock, mock.title)}</section>}
      {AREAS.map(([prefix, label]) => (
        <section key={prefix} className="space-y-2">
          <h2 className="text-sm uppercase tracking-wide text-muted-foreground">{label}</h2>
          {topics?.filter((t) => t.slug.startsWith(prefix + "-")).map((t) => {
            const q = quizzes?.find((x) => x.topic_id === t.id);
            return q ? card(q, t.name) : null;
          })}
        </section>
      ))}
    </div>
  );
}
