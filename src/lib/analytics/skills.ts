// Pure: skill levels derived from activity counts. No imports.
export type Skill = { name: string; kind: "language" | "dsa" | "project"; count: number; score: number; level: "Beginner" | "Intermediate" | "Advanced" }; // score = the value level() was computed from
export const level = (n: number): Skill["level"] => (n >= 8 ? "Advanced" : n >= 3 ? "Intermediate" : "Beginner");

const LANG: Record<string, string> = { python: "Python", javascript: "JavaScript", java: "Java", cpp: "C++" };

export function deriveSkills(opts: {
  accepted: { language: string; topic: string | null }[]; // accepted submissions (distinct problems not required: more solves = more practice)
  techStacks: string[][];
}): Skill[] {
  const count = (items: string[]) => { const m = new Map<string, number>(); items.forEach((i) => m.set(i, (m.get(i) ?? 0) + 1)); return m; };
  const out: Skill[] = [];
  count(opts.accepted.map((a) => LANG[a.language] ?? a.language)).forEach((n, name) => out.push({ name, kind: "language", count: n, score: n, level: level(n) }));
  count(opts.accepted.flatMap((a) => (a.topic ? [a.topic] : []))).forEach((n, name) => out.push({ name, kind: "dsa", count: n, score: n, level: level(n) }));
  count(opts.techStacks.flat().map((t) => t.trim()).filter(Boolean)).forEach((n, name) => out.push({ name, kind: "project", count: n, score: n * 3, level: level(n * 3) })); // one project using a tech ~ Intermediate
  return out.sort((a, b) => b.count - a.count);
}
