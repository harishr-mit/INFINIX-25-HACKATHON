import { createClient } from "@/lib/supabase/server";
import { solvedIds } from "@/lib/dsa";
import { ProblemList } from "./list";

export default async function Problems() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: topics }, { data: problems }, { data: subs }, solved] = await Promise.all([
    sb.from("topics").select("id, slug, name").eq("area", "dsa").order("sort"),
    sb.from("problems").select("id, slug, title, difficulty, topic_id").order("id"),
    sb.from("submissions").select("problem_id").eq("user_id", user!.id),
    solvedIds(sb, user!.id),
  ]);
  const attempted = new Set((subs ?? []).map((s) => s.problem_id as number));
  const rows = (problems ?? []).map((p) => ({
    slug: p.slug, title: p.title, difficulty: p.difficulty as "easy" | "medium" | "hard", topic: p.topic_id as number,
    status: solved.has(p.id) ? "solved" : attempted.has(p.id) ? "attempted" : "todo",
  })) as React.ComponentProps<typeof ProblemList>["rows"];
  // daily problem: same for everyone on a given UTC day
  const daily = rows.length ? rows[Math.floor(Date.now() / 864e5) % rows.length] : null;
  return <ProblemList rows={rows} topics={topics ?? []} daily={daily} solvedCount={solved.size} />;
}
