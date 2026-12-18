import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { solvedIds } from "@/lib/dsa";
import { Progress } from "@/components/ui/progress";
import { PracticeTabs } from "@/components/practice-tabs";

export default async function Dsa() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: topics }, { data: problems }, { data: manual }, solved] = await Promise.all([
    sb.from("topics").select("id, slug, name").eq("area", "dsa").order("sort"),
    sb.from("problems").select("id, topic_id"),
    sb.from("manual_solves").select("topic_id").eq("user_id", user!.id),
    solvedIds(sb, user!.id),
  ]);
  const total = problems?.length ?? 0;
  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold">DSA practice</h1>
      <PracticeTabs active="roadmap" />
      <p className="text-sm text-muted-foreground">Pick a topic to see its problem roadmap, then solve in the built-in editor. {solved.size}/{total} built-in problems solved · {manual?.length ?? 0} logged from other platforms</p>
      <div className="space-y-2">
        {topics?.map((t) => {
          const ps = problems?.filter((p) => p.topic_id === t.id) ?? [];
          const done = ps.filter((p) => solved.has(p.id)).length;
          const extra = manual?.filter((m) => m.topic_id === t.id).length ?? 0;
          return (
            <Link key={t.id} href={`/dsa/${t.slug}`} className="block rounded-lg border p-4 hover:bg-muted/40">
              <div className="mb-2 flex justify-between text-sm">
                <span className="font-medium">{t.name}</span>
                <span className="text-muted-foreground">{done}/{ps.length}{extra ? ` (+${extra} logged)` : ""}</span>
              </div>
              <Progress value={ps.length ? (done / ps.length) * 100 : 0} />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
