import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { solvedIds } from "@/lib/dsa";
import { Badge } from "@/components/ui/badge";

const color = { easy: "text-green-400", medium: "text-yellow-400", hard: "text-red-400" } as const;

export default async function Roadmap({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data: t } = await sb.from("topics").select("id, name").eq("slug", topic).single();
  if (!t) notFound();
  const [{ data: problems }, solved] = await Promise.all([
    sb.from("problems").select("id, slug, title, difficulty, roadmap_step").eq("topic_id", t.id).order("roadmap_step"),
    solvedIds(sb, user!.id),
  ]);
  return (
    <div className="max-w-5xl space-y-4">
      <Link href="/dsa" className="text-sm text-muted-foreground hover:underline">← Code</Link>
      <h1 className="text-2xl font-semibold">{t.name} roadmap</h1>
      <ol className="relative ml-3 border-l pl-6">
        {problems?.map((p) => (
          <li key={p.id} className="relative pb-5 last:pb-0">
            <span className={`absolute -left-[31px] top-3 size-3 rounded-full border-2 ${solved.has(p.id) ? "border-green-500 bg-green-500" : "border-muted-foreground bg-background"}`} />
            <Link href={`/problems/${p.slug}`} className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/40">
              <span><span className="mr-2 text-muted-foreground">{p.roadmap_step}.</span>{p.title}</span>
              <Badge variant="outline" className={color[p.difficulty as keyof typeof color]}>{p.difficulty}</Badge>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
