import { createClient } from "@/lib/supabase/server";
import { loadActivity } from "@/lib/analytics/load";
import { deriveSkills } from "@/lib/analytics/skills";

// the meter shows the level itself (1/2/3 segments), so bar and label can never disagree
const LEVEL_STYLE = { Advanced: ["text-success", "bg-success", 3], Intermediate: ["text-warning", "bg-warning", 2], Beginner: ["text-muted-foreground", "bg-muted-foreground/60", 1] } as const;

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
    const list = skills.filter((s) => s.kind === kind).sort((x, y) => y.count - x.count);
    return list.length ? (
      <div className="space-y-2">
        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
        <ul className="divide-y divide-border/60">
          {list.map((s) => (
            <li key={s.name} title={`${s.count} accepted/used`} className="flex items-center gap-3 py-1.5 text-sm">
              <span className="min-w-0 flex-1 truncate">{s.name}</span>
              <span className="flex w-16 gap-0.5" aria-hidden>{[1, 2, 3].map((n) => <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= LEVEL_STYLE[s.level][2] ? LEVEL_STYLE[s.level][1] : "bg-white/10"}`} />)}</span>
              <span className={`w-24 text-right text-xs ${LEVEL_STYLE[s.level][0]}`}>{s.level}</span>
            </li>
          ))}
        </ul>
      </div>
    ) : null;
  };
  return (
    <section className="glass space-y-5 p-5">
      <div>
        <h2 className="font-medium">Skills</h2>
        <p className="text-xs text-muted-foreground">Derived from accepted solutions and project stacks. Beginner 1-2, Intermediate 3-7, Advanced 8+ uses.</p>
      </div>
      {group("language", "Languages")}{group("dsa", "DSA topics")}{group("project", "Project technologies")}
      {!skills.length && <p className="text-sm text-muted-foreground">Solve problems or add a project to see skills here.</p>}
    </section>
  );
}
