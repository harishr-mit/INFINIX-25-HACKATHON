// Pure: "what to solve next" from topic scores + optional company focus. Self-check: scripts/test-recommend.ts
import type { BankProblem, Diff } from "./problem-bank"; // type-only so node can run this file without a resolver

export type RecTopic = { slug: string; name: string; score: number };
export type RecBuiltin = { slug: string; title: string; difficulty: Diff; topic: string; done: boolean };
export type RecInput = {
  topics: RecTopic[]; solved: { title: string; slug: string }[]; // solved = LeetCode recentAc (only the latest ~20, so older solves can reappear)
  builtin: RecBuiltin[]; bank: BankProblem[]; company?: { name: string; focus: Record<string, number> } | null; limit?: number;
};
export type Rec = { key: string; source: "leetcode" | "builtin"; topic: string; topicName: string; title: string; difficulty: Diff; pattern: string; href: string; why: string; minutes: number };
export type LadderItem = Omit<Rec, "why"> & { status: "done" | "next" | "later" };
export type Recs = { next: Rec[]; daily: Rec[]; ladders: { topic: string; name: string; score: number; items: LadderItem[] }[] };

const ORDER: Diff[] = ["easy", "medium", "hard"];
const MIN: Record<Diff, number> = { easy: 15, medium: 30, hard: 50 };
const CORE = ["arrays", "strings", "hashing", "binary-search", "trees", "graphs", "dp", "greedy"]; // same set unified.ts treats as interview-core
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** Next difficulty step: mostly easy below 30, medium 30-70, hard above. */
export const targetDifficulty = (score: number): Diff => (score < 30 ? "easy" : score <= 70 ? "medium" : "hard");

export function recommend(inp: RecInput): Recs {
  const done = new Set(inp.solved.flatMap((s) => [norm(s.slug), norm(s.title)]));
  const co = inp.company ?? null;
  const fsum = co ? Object.values(co.focus).reduce((a, b) => a + b, 0) || 1 : 1;
  const imp = (slug: string) => (co ? co.focus[slug] ?? 0 : CORE.includes(slug) ? 6 : 3);

  const ladders = inp.topics.map((t) => {
    const pool = [
      ...inp.builtin.filter((b) => b.topic === t.slug).map((b) => ({ r: { key: `b:${b.slug}`, source: "builtin" as const, topic: t.slug, topicName: t.name, title: b.title, difficulty: b.difficulty, pattern: "PlacePrep problem", href: `/problems/${b.slug}`, minutes: MIN[b.difficulty] }, d: b.done })),
      ...inp.bank.filter((p) => p.topic === t.slug).map((p) => ({ r: { key: `l:${p.slug}`, source: "leetcode" as const, topic: t.slug, topicName: t.name, title: p.title, difficulty: p.difficulty, pattern: p.pattern, href: `https://leetcode.com/problems/${p.slug}/`, minutes: MIN[p.difficulty] }, d: done.has(norm(p.slug)) || done.has(norm(p.title)) })),
    ].sort((a, b) => ORDER.indexOf(a.r.difficulty) - ORDER.indexOf(b.r.difficulty)); // stable: built-in first within a difficulty
    return { t, pool };
  });

  // weakest important topics first; with a company, topics it ignores are dropped
  const ranked = ladders.filter((l) => imp(l.t.slug) > 0).map((l) => ({ ...l, pri: imp(l.t.slug) * (100 - l.t.score) })).sort((a, b) => b.pri - a.pri).slice(0, 8);
  const picked = new Set<string>(), next: Rec[] = [], limit = inp.limit ?? 10;
  const why = (t: RecTopic, r: Omit<Rec, "why">) => {
    const w = co ? imp(t.slug) : 0;
    const tail = w ? ` and ${co!.name} weights it ${Math.round((100 * w) / fsum)}%` : !co && CORE.includes(t.slug) ? ", a core interview topic" : "";
    return `${t.name} is ${Math.round(t.score)}/100${tail}. ${cap(r.difficulty)} step${r.source === "leetcode" ? `: ${r.pattern}` : ", solve it in the built-in editor"}.`;
  };
  for (let round = 0; round < limit && next.length < limit; round++) {
    let added = false;
    for (const l of ranked) {
      if (next.length >= limit) break;
      const want = ORDER.indexOf(targetDifficulty(l.t.score));
      const c = l.pool.filter((x) => !x.d && !picked.has(x.r.key)).sort((a, b) => Math.abs(ORDER.indexOf(a.r.difficulty) - want) - Math.abs(ORDER.indexOf(b.r.difficulty) - want) || ORDER.indexOf(a.r.difficulty) - ORDER.indexOf(b.r.difficulty))[0];
      if (!c) continue;
      picked.add(c.r.key); next.push({ ...c.r, why: why(l.t, c.r) }); added = true;
    }
    if (!added) break;
  }
  const seen = new Set<string>(), daily = next.filter((r) => !seen.has(r.topic) && !!seen.add(r.topic)).slice(0, 3);
  return {
    next, daily,
    ladders: ladders.map(({ t, pool }) => ({ topic: t.slug, name: t.name, score: t.score, items: pool.map(({ r, d }) => ({ ...r, status: d ? "done" as const : picked.has(r.key) ? "next" as const : "later" as const })) })),
  };
}
