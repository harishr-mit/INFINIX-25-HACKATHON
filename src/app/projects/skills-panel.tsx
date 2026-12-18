import { createClient } from "@/lib/supabase/server";
import { loadActivity } from "@/lib/analytics/load";
import { deriveSkills } from "@/lib/analytics/skills";
import { Badge } from "@/components/ui/badge";

const LEVEL_STYLE = { Advanced: "text-green-400", Intermediate: "text-yellow-400", Beginner: "text-muted-foreground" } as const;

/** Server component: derived skills. Render on /profile. */
export async function SkillsPanel() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: projects }, a] = await Promise.all([
    sb.from("projects").select("tech_stack").eq("user_id", user!.id),
    loadActivity(sb, user!.id),
  ]);
  const topicOf = new Map(a.problems.map((p) => [p.id, p.topic_id]));
  const skills = deriveSkills({
    accepted: a.submissions.filter((s) => s.status === "accepted").map((s) => ({ language: s.language, topic: a.topicName(topicOf.get(s.problem_id) ?? null) || null })),
    techStacks: (projects ?? []).map((p) => p.tech_stack ?? []),
  });
  const group = (kind: string, label: string) => {
    const list = skills.filter((s) => s.kind === kind);
    return list.length ? (
      <div><div className="mb-1 text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
        <div className="flex flex-wrap gap-2">{list.map((s) => <Badge key={s.name} variant="outline" title={`${s.count} accepted/used`} className={`h-6 px-2.5 text-[0.8rem] ${LEVEL_STYLE[s.level]}`}>{s.name} · {s.level}</Badge>)}</div></div>
    ) : null;
  };
  return (
    <section className="space-y-3 rounded-lg border bg-card p-4">
      <h2 className="font-medium">Skills</h2>
      <p className="text-sm text-muted-foreground">Worked out automatically from your accepted solutions and project tech stacks. Beginner: 1-2 uses. Intermediate: 3-7. Advanced: 8 or more (a technology used in one project counts as Intermediate).</p>
      {group("language", "Languages")}{group("dsa", "DSA topics")}{group("project", "Project technologies")}
      {!skills.length && <p className="text-sm text-muted-foreground">Solve problems or add a project to see skills here.</p>}
    </section>
  );
}
