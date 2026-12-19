// Pure helpers for /compare: handle validation, platform stats -> comparable metrics/topics, rule-based verdict.
import { CANON_TOPICS, CF_TAG_WEIGHT, canonTopic, mergeTagCounts } from "@/lib/analytics/topics";
import type { CodeforcesStats, GitHubStats, LeetCodeStats } from "@/lib/integrations/types";

export type Plat = { lc: LeetCodeStats | null; cf: CodeforcesStats | null; gh: GitHubStats | null };
export const HANDLE_RE = /^[A-Za-z0-9_.-]{1,40}$/;
/** Trimmed handle if it passes the charset check, else undefined. */
export const cleanHandle = (v: unknown) => { const s = (Array.isArray(v) ? v[0] : v)?.toString().trim(); return s && HANDLE_RE.test(s) ? s : undefined; };

/** Platform-only topic coverage (same mapping as unified.ts, without built-in practice, so both sides are comparable). */
export function topicCounts(p: Plat): Record<string, number> {
  const out: Record<string, number> = {};
  const part = (tags: { tag: string; n: number }[], w: number) => {
    const by = new Map<string, number[]>();
    tags.forEach(({ tag, n }) => { const c = canonTopic(tag); if (c) by.set(c, [...(by.get(c) ?? []), n]); });
    by.forEach((ns, c) => { out[c] = (out[c] ?? 0) + Math.round(mergeTagCounts(ns) * w); });
  };
  part(p.lc?.tags.map((t) => ({ tag: t.slug, n: t.solved })) ?? [], 1);
  part(p.cf?.solvedByTag.map((t) => ({ tag: t.tag, n: t.solved })) ?? [], CF_TAG_WEIGHT);
  return out;
}

export type Metric = { key: string; label: string; a: number | null; b: number | null };
export function metrics(a: Plat, b: Plat): Metric[] {
  const m = (key: string, label: string, f: (p: Plat) => number | null | undefined): Metric => ({ key, label, a: f(a) ?? null, b: f(b) ?? null });
  return [
    m("lcAll", "LeetCode solved", (p) => p.lc?.solved.all), m("lcE", "Easy", (p) => p.lc?.solved.easy), m("lcM", "Medium", (p) => p.lc?.solved.medium), m("lcH", "Hard", (p) => p.lc?.solved.hard),
    m("lcRating", "LC contest rating", (p) => p.lc?.contest?.rating && Math.round(p.lc.contest.rating)), m("lcContests", "LC contests", (p) => p.lc?.contest?.attended),
    m("cfRating", "CF rating", (p) => p.cf?.rating), m("cfMax", "CF max rating", (p) => p.cf?.maxRating), m("cfSolved", "CF solved", (p) => p.cf?.solved),
    m("ghContrib", "GitHub contributions", (p) => p.gh?.contributions?.total), m("ghStars", "GitHub stars", (p) => p.gh?.stars), m("ghRepos", "Public repos", (p) => p.gh?.publicRepos),
    m("langs", "Languages used", (p) => { const s = new Set<string>(); p.lc?.languages.forEach((l) => s.add(l.language.toLowerCase())); p.cf?.languages.forEach((l) => s.add(l.language.split(/[ (]/)[0].toLowerCase())); p.gh?.languages.forEach((l) => s.add(l.language.toLowerCase())); return s.size || null; }),
  ];
}
/** "a" | "b" | "tie" | null (null when either side has no data). */
export const winner = (m: Metric) => (m.a == null || m.b == null ? null : m.a === m.b ? "tie" : m.a > m.b ? "a" : "b");

/** Short rule-based sentences, "you" = side a, `them` = display name of side b. */
export function verdict(a: Plat, b: Plat, them: string): string[] {
  const ta = topicCounts(a), tb = topicCounts(b), out: string[] = [];
  const diffs = CANON_TOPICS.map((t) => ({ name: t.name, x: ta[t.slug] ?? 0, y: tb[t.slug] ?? 0 })).map((d) => ({ ...d, gap: Math.abs(d.x - d.y) })).filter((d) => d.gap >= 3).sort((p, q) => q.gap - p.gap);
  const theirs = diffs.find((d) => d.y > d.x), mine = diffs.find((d) => d.x > d.y);
  const ratio = (d: { x: number; y: number }, hi: number, lo: number) => (lo === 0 ? "" : ` by ${Math.round((hi / lo) * 10) / 10}x`);
  if (theirs) out.push(`${them} leads in ${theirs.name}${ratio(theirs, theirs.y, theirs.x)} (${theirs.y} vs ${theirs.x}).`);
  if (mine) out.push(`You lead in ${mine.name}${ratio(mine, mine.x, mine.y)} (${mine.x} vs ${mine.y}).`);
  const cmp = (x: number | null | undefined, y: number | null | undefined, what: string) => { if (x == null || y == null || x === y) return; out.push(x > y ? `You lead in ${what} (${x} vs ${y}).` : `${them} leads in ${what} (${y} vs ${x}).`); };
  cmp(a.lc?.contest?.rating && Math.round(a.lc.contest.rating), b.lc?.contest?.rating && Math.round(b.lc.contest.rating), "LeetCode contests");
  cmp(a.cf?.rating, b.cf?.rating, "Codeforces contests");
  cmp(a.gh?.contributions?.total, b.gh?.contributions?.total, "GitHub activity");
  cmp(a.lc?.solved.hard, b.lc?.solved.hard, "LeetCode hard problems");
  return out.length ? out.slice(0, 5) : ["Not enough overlapping data to call a winner. Connect more handles."];
}
