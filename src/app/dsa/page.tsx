import Link from "next/link";
import { BarChart3, Code2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { solvedIds } from "@/lib/dsa";
import { PracticeTabs } from "@/components/practice-tabs";
import { BentoCard, BentoGrid, PageShell, Ring, Sparkline } from "@/components/kit";
import { BarRow, DIFF_COLOR, Donut, Legend, dailyCounts } from "./parts";

export default async function Dsa() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: topics }, { data: problems }, { data: manual }, { data: accepted }, solved] = await Promise.all([
    sb.from("topics").select("id, slug, name").eq("area", "dsa").order("sort"),
    sb.from("problems").select("id, topic_id, difficulty"),
    sb.from("manual_solves").select("topic_id, solved_at").eq("user_id", user!.id),
    sb.from("submissions").select("problem_id, created_at").eq("user_id", user!.id).eq("status", "accepted").order("created_at"),
    solvedIds(sb, user!.id),
  ]);
  const all = problems ?? [];
  const byDiff = (d: string, only?: Set<number>) => all.filter((p) => p.difficulty === d && (!only || only.has(p.id))).length;
  const slices = (["easy", "medium", "hard"] as const).map((d) => ({ label: d, value: byDiff(d, solved), color: DIFF_COLOR[d] }));
  // first accepted submission per problem = the solve date
  const first = new Map<number, string>();
  for (const a of accepted ?? []) if (!first.has(a.problem_id)) first.set(a.problem_id, a.created_at);
  const spark = dailyCounts([...first.values(), ...(manual ?? []).map((m) => m.solved_at)]);
  const rows = (topics ?? []).map((t) => {
    const ps = all.filter((p) => p.topic_id === t.id), done = ps.filter((p) => solved.has(p.id)).length;
    return { ...t, total: ps.length, done, extra: manual?.filter((m) => m.topic_id === t.id).length ?? 0, split: (["easy", "medium", "hard"] as const).map((d) => ps.filter((p) => p.difficulty === d).length) };
  });
  const pct = all.length ? (solved.size / all.length) * 100 : 0;
  return (
    <PageShell title="DSA" subtitle={`${solved.size}/${all.length} built-in problems solved · ${manual?.length ?? 0} logged from other platforms`}>
      <PracticeTabs active="roadmap" />
      <BentoGrid>
        <BentoCard span={4} title="Solved by difficulty" icon={Code2}>
          <div className="flex items-center gap-5">
            <Donut slices={slices}><div><div className="text-2xl font-semibold tabular-nums">{solved.size}</div><div className="text-xs text-muted-foreground">solved</div></div></Donut>
            <div className="flex-1"><Legend items={slices} /></div>
          </div>
        </BentoCard>
        <BentoCard span={4} title="Topic coverage" icon={BarChart3}>
          <div className="space-y-2.5">{[...rows].sort((a, b) => b.done / (b.total || 1) - a.done / (a.total || 1)).slice(0, 5).map((r) => <BarRow key={r.id} label={r.name} value={r.done} max={r.total} right={`${r.done}/${r.total}`} />)}</div>
        </BentoCard>
        <BentoCard span={4} title="Last 30 days">
          <div className="flex items-end justify-between gap-3">
            <div><div className="text-3xl font-semibold tabular-nums">{spark.reduce((a, b) => a + b, 0)}</div><div className="text-xs text-muted-foreground">solves, built-in and logged</div></div>
            <Ring value={pct} size={72} stroke={7}><span className="text-sm font-semibold tabular-nums">{Math.round(pct)}%</span></Ring>
          </div>
          <Sparkline data={spark} width={260} height={48} className="mt-3 w-full text-primary" />
        </BentoCard>
      </BentoGrid>
      <Link href="/analytics" className="glass lift flex items-center justify-between gap-3 px-4 py-3 text-sm">
        <span>LeetCode and Codeforces solves are merged in Analytics.</span><span className="font-medium text-primary">Open analytics →</span>
      </Link>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => (
          <Link key={r.id} href={`/dsa/${r.slug}`} className="glass lift fade-up flex items-center gap-4 p-4">
            <Ring value={r.total ? (r.done / r.total) * 100 : 0} size={64} stroke={6} color={r.total && r.done === r.total ? "success" : "brand"}><span className="text-xs font-semibold tabular-nums">{r.done}/{r.total}</span></Ring>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{r.name}</div>
              <div className="mt-1 flex gap-2 text-xs">
                {r.split.map((n, i) => n > 0 && <span key={i} className="inline-flex items-center gap-1 text-muted-foreground"><i className="size-2 rounded-full" style={{ background: Object.values(DIFF_COLOR)[i] }} />{n}</span>)}
                {r.extra > 0 && <span className="text-muted-foreground">+{r.extra} logged</span>}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </PageShell>
  );
}
