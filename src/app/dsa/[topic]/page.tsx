import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { solvedIds } from "@/lib/dsa";
import { PageShell, Ring } from "@/components/kit";
import { DIFF_CLS } from "../parts";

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
  const done = problems?.filter((p) => solved.has(p.id)).length ?? 0, total = problems?.length ?? 0;
  return (
    <PageShell width="narrow" title={`${t.name} roadmap`} subtitle={<Link href="/dsa" className="hover:text-foreground">← DSA</Link>}
      actions={<Ring value={total ? (done / total) * 100 : 0} size={64} stroke={6}><span className="text-xs font-semibold tabular-nums">{done}/{total}</span></Ring>}>
      <ol className="relative ml-3 border-l border-white/10 pl-6">
        {problems?.map((p) => (
          <li key={p.id} className="relative pb-4 last:pb-0">
            <span className={`absolute -left-[31px] top-4 size-3 rounded-full border-2 ${solved.has(p.id) ? "border-success bg-success" : "border-muted-foreground bg-background"}`} />
            <Link href={`/problems/${p.slug}`} className="glass lift flex items-center justify-between gap-3 p-3">
              <span><span className="mr-2 text-muted-foreground">{p.roadmap_step}.</span>{p.title}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${DIFF_CLS[p.difficulty as keyof typeof DIFF_CLS]}`}>{p.difficulty}</span>
            </Link>
          </li>
        ))}
      </ol>
    </PageShell>
  );
}
