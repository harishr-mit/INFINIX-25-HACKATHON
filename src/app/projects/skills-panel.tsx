import { createClient } from "@/lib/supabase/server";
import { loadActivity } from "@/lib/analytics/load";
import { deriveSkills, level, type Skill } from "@/lib/analytics/skills";
import { getUnified } from "@/lib/analytics/unified";

// "GNU C++17", "Python3", "PyPy 3" -> one name per language family
const langName = (l: string) => { const x = l.toLowerCase(); return x.includes("c++") || x === "cpp" ? "C++" : x.includes("py") ? "Python" : x.includes("javascript") || x.includes("node") ? "JavaScript" : x.includes("typescript") ? "TypeScript" : /\bjava\b/.test(x) ? "Java" : x.includes("kotlin") ? "Kotlin" : x.startsWith("go") ? "Go" : x.includes("rust") ? "Rust" : /^(gnu )?c\d*$|^c$/.test(x) ? "C" : l; };

// the meter shows the level itself (1/2/3 segments), so bar and label can never disagree
const LEVEL_STYLE = { Advanced: ["text-success", "bg-success", 3], Intermediate: ["text-warning", "bg-warning", 2], Beginner: ["text-muted-foreground", "bg-muted-foreground/60", 1] } as const;

/** Server component: derived skills. Render on /profile. */
export async function SkillsPanel() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: projects }, a, u] = await Promise.all([
    sb.from("projects").select("tech_stack").eq("user_id", user!.id),
    loadActivity(sb, user!.id),
    getUnified(),
  ]);
  const topicOf = new Map(a.problems.map((p) => [p.id, p.topic_id]));
  const skills = deriveSkills({
    accepted: a.submissions.filter((s) => s.status === "accepted").map((s) => ({ language: s.language, topic: a.topicName(topicOf.get(s.problem_id) ?? null) || null })),
    techStacks: (projects ?? []).map((p) => p.tech_stack ?? []),
  }).filter((k) => k.kind === "project");
  // languages: solves on every platform; DSA topics: the cross-platform topic score (same as Analytics → Topics)
  const lang = new Map<string, number>();
  const add = (l: string, n: number) => { if (n > 0) lang.set(langName(l), (lang.get(langName(l)) ?? 0) + n); };
  a.submissions.filter((x) => x.status === "accepted").forEach((x) => add(x.language, 1));
  u.platforms.leetcode?.data.languages.forEach((x) => add(x.language, x.solved));
  u.platforms.codeforces?.data.languages.forEach((x) => add(x.language, x.solved));
  lang.forEach((n, name) => skills.push({ name, kind: "language", count: n, score: n, level: level(n) }));
  const byScore = (n: number): Skill["level"] => (n >= 70 ? "Advanced" : n >= 35 ? "Intermediate" : "Beginner");
  u.topics.filter((t) => t.total > 0).sort((x, y) => y.score - x.score).slice(0, 12)
    .forEach((t) => skills.push({ name: t.name, kind: "dsa", count: t.total, score: t.score, level: byScore(t.score) }));
  const group = (kind: string, label: string) => {
    const list = skills.filter((s) => s.kind === kind).sort((x, y) => y.score - x.score).slice(0, 12);
    return list.length ? (
      <div className="space-y-2">
        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
        <ul className="divide-y divide-border/60">
          {list.map((s) => (
            <li key={s.name} title={s.kind === "dsa" ? `topic score ${s.score}/100 from ${s.count} solves` : `${s.count} solved/used`} className="flex items-center gap-3 py-1.5 text-sm">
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
        <p className="text-xs text-muted-foreground">From your LeetCode, Codeforces and PlacePrep solves and your project stacks. Topics use the cross-platform topic score (Advanced 70+, Intermediate 35+).</p>
      </div>
      {group("language", "Languages")}{group("dsa", "DSA topics")}{group("project", "Project technologies")}
      {!skills.length && <p className="text-sm text-muted-foreground">Solve problems or add a project to see skills here.</p>}
    </section>
  );
}
