import type { Unified } from "@/lib/analytics/unified";

// Typical focus per topic (0-10), APPROXIMATE, drawn from public interview experiences. Not official company data.
export type Company = {
  slug: string; name: string; short: string; color: string;
  focus: Record<string, number>; mix: [number, number, number]; /* easy/medium/hard % */
  minSolved: number; cfHint: string; aptitude: number; /* 0-1 importance */ rounds: { name: string; note: string }[];
};

const R = (...r: [string, string][]) => r.map(([name, note]) => ({ name, note }));
const OA = R(["Online assessment", "2 DSA problems, 60-90 min"]);

export const COMPANIES: Company[] = [
  { slug: "amazon", name: "Amazon", short: "AZ", color: "#ff9900", focus: { arrays: 8, strings: 6, hashing: 7, trees: 8, graphs: 7, "linked-list": 5, dp: 6, heap: 6, "stack-queue": 5, greedy: 5, "binary-search": 5, backtracking: 4 }, mix: [15, 65, 20], minSolved: 250, cfHint: "~1400+", aptitude: 0.4, rounds: [...OA, ...R(["Work-style survey", "Leadership principles"], ["Technical rounds x3", "DSA + LLD, behavioural in each"], ["Bar raiser", "Deep behavioural + problem solving"])] },
  { slug: "microsoft", name: "Microsoft", short: "MS", color: "#00a4ef", focus: { arrays: 7, strings: 7, "linked-list": 7, trees: 8, graphs: 5, dp: 6, sorting: 5, "stack-queue": 5, "binary-search": 5, backtracking: 4, "bit-manipulation": 3 }, mix: [15, 60, 25], minSolved: 250, cfHint: "~1400+", aptitude: 0.3, rounds: [...OA, ...R(["Technical 1-3", "DSA, design basics, code quality"], ["As-appropriate (AA)", "Hiring-manager round"])] },
  { slug: "google", name: "Google", short: "GO", color: "#4285f4", focus: { graphs: 9, dp: 9, trees: 8, arrays: 7, "binary-search": 7, math: 6, greedy: 6, backtracking: 6, strings: 5, heap: 5, tries: 4, "bit-manipulation": 4, geometry: 2 }, mix: [5, 50, 45], minSolved: 400, cfHint: "~1800+", aptitude: 0.1, rounds: [...R(["Online assessment", "2 hard-leaning problems"], ["Phone screen", "1 problem, 45 min"], ["Onsite x4-5", "DSA-heavy, Googleyness round"])] },
  { slug: "flipkart", name: "Flipkart", short: "FK", color: "#2874f0", focus: { arrays: 7, trees: 7, graphs: 6, dp: 7, "linked-list": 5, heap: 5, strings: 5, hashing: 5, greedy: 4, backtracking: 4 }, mix: [10, 60, 30], minSolved: 250, cfHint: "~1500+", aptitude: 0.3, rounds: [...OA, ...R(["Machine coding", "Build a small system in 90 min"], ["DSA rounds x2", "Medium-hard problems"], ["Hiring manager", "Design + behavioural"])] },
  { slug: "adobe", name: "Adobe", short: "AD", color: "#fa0f00", focus: { arrays: 7, strings: 7, "linked-list": 6, trees: 7, dp: 6, "stack-queue": 5, sorting: 5, math: 5, "bit-manipulation": 4, hashing: 5 }, mix: [20, 60, 20], minSolved: 200, cfHint: "~1300+", aptitude: 0.5, rounds: [...R(["Online test", "Aptitude + coding + MCQs"], ["Technical x3", "DSA, OOP, project deep-dive"], ["HR", "Fit and compensation"])] },
  { slug: "goldman-sachs", name: "Goldman Sachs", short: "GS", color: "#7399c6", focus: { arrays: 7, dp: 7, math: 7, "number-theory": 5, strings: 5, hashing: 5, trees: 5, greedy: 5, sorting: 5, implementation: 4 }, mix: [15, 60, 25], minSolved: 250, cfHint: "~1500+", aptitude: 0.8, rounds: [...R(["Aptitude + coding test", "Heavy on quant and puzzles"], ["Technical x2", "DSA, DBMS/OS fundamentals"], ["Hiring manager", "Behavioural"])] },
  { slug: "atlassian", name: "Atlassian", short: "AT", color: "#2684ff", focus: { arrays: 6, trees: 6, graphs: 6, dp: 5, hashing: 6, strings: 5, "stack-queue": 5, heap: 4, implementation: 7 }, mix: [10, 65, 25], minSolved: 220, cfHint: "~1400+", aptitude: 0.2, rounds: [...OA, ...R(["Coding + data structures", "Clean code focus"], ["System design", "Practical design"], ["Values interview", "Culture fit"])] },
  { slug: "uber", name: "Uber", short: "UB", color: "#e5e5e5", focus: { graphs: 8, dp: 7, arrays: 7, trees: 7, heap: 6, "binary-search": 5, hashing: 5, greedy: 5, backtracking: 4, strings: 4 }, mix: [5, 55, 40], minSolved: 350, cfHint: "~1700+", aptitude: 0.1, rounds: [...OA, ...R(["DSA x2", "Medium-hard"], ["System design", "Real-time systems"], ["Bar raiser", "Behavioural + problem solving"])] },
  { slug: "walmart", name: "Walmart Global Tech", short: "WM", color: "#0071ce", focus: { arrays: 7, strings: 6, "linked-list": 6, trees: 6, dp: 6, graphs: 5, hashing: 5, sorting: 5, "stack-queue": 5, greedy: 4 }, mix: [20, 60, 20], minSolved: 200, cfHint: "~1300+", aptitude: 0.5, rounds: [...R(["Online assessment", "Coding + aptitude"], ["Technical x2", "DSA, projects, SQL"], ["Managerial + HR", "Behavioural"])] },
  { slug: "oracle", name: "Oracle", short: "OR", color: "#f80000", focus: { arrays: 6, strings: 6, "linked-list": 6, trees: 6, sorting: 6, hashing: 5, dp: 4, "stack-queue": 5, math: 4, "binary-search": 4 }, mix: [25, 60, 15], minSolved: 150, cfHint: "~1200+", aptitude: 0.5, rounds: [...R(["Online test", "MCQs (CS fundamentals) + coding"], ["Technical x2-3", "DSA, DBMS, OS, Java/OOP"], ["HR", "Fit"])] },
  { slug: "tcs-digital", name: "TCS Digital", short: "TC", color: "#3aa0e6", focus: { arrays: 5, strings: 5, math: 5, sorting: 4, implementation: 6, hashing: 3, "number-theory": 3, "linked-list": 3, dp: 2 }, mix: [45, 45, 10], minSolved: 80, cfHint: "not needed", aptitude: 1, rounds: [...R(["TCS NQT", "Aptitude, reasoning, verbal + 2 coding"], ["Digital technical", "Projects, basics, coding"], ["HR + managerial", "Communication"])] },
  { slug: "infosys-zoho", name: "Infosys SP / Zoho", short: "IZ", color: "#00a98f", focus: { implementation: 7, arrays: 6, strings: 6, math: 6, sorting: 5, "number-theory": 4, "linked-list": 4, hashing: 4, "stack-queue": 4, dp: 3, geometry: 2 }, mix: [35, 50, 15], minSolved: 100, cfHint: "~1100+", aptitude: 0.8, rounds: [...R(["Aptitude + logic round", "Timed reasoning and quant"], ["Programming rounds", "Pattern / logic coding, no libraries (Zoho)"], ["Technical + HR", "Projects and fundamentals"])] },
];

export const getCompany = (slug?: string) => COMPANIES.find((c) => c.slug === slug);

export type Gap = { slug: string; name: string; weight: number; score: number; impact: number; have: number; need: number };
export type Extra = { label: string; have: number; need: number; unit: string };
export type Match = { match: number; topic: number; volume: number; aptitude: number; hard: number; contest: number; interview: number; focusTopics: { slug: string; name: string; weight: number; score: number; have: number; need: number }[]; gaps: Gap[]; extras: Extra[] };
/** Everything matchProfile needs, so it can be tested without a Unified. topics[].total = solved count blended across platforms. */
export type Profile = { topics: { slug: string; name?: string; total: number }[]; easy: number; medium: number; hard: number; cf: number | null; lcContest: number | null; interview: number; aptitude: number };

// Bar per tier: solved needed per focus-weight point, hard solves, CF/LC-contest rating, and how much hard + contest count toward the match.
const TIERS = {
  1: { depth: 45, hard: 200, rating: 2100, hardW: 0.15, ratingW: 0.18 }, // Google, Uber, Atlassian
  2: { depth: 32, hard: 90, rating: 1700, hardW: 0.08, ratingW: 0.08 }, // Amazon, Microsoft, Flipkart, Goldman
  3: { depth: 24, hard: 30, rating: 1400, hardW: 0.03, ratingW: 0.03 }, // Adobe, Walmart, Oracle
  4: { depth: 22, hard: 0, rating: 0, hardW: 0, ratingW: 0 }, // TCS Digital, Infosys SP / Zoho
} as const;
const TIER: Record<string, keyof typeof TIERS> = { google: 1, uber: 1, atlassian: 1, amazon: 2, microsoft: 2, flipkart: 2, "goldman-sachs": 2, adobe: 3, walmart: 3, oracle: 3, "tcs-digital": 4, "infosys-zoho": 4 };
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export const toProfile = (u: Unified): Profile => ({
  topics: u.topics, easy: u.totals.easy, medium: u.totals.medium, hard: u.platforms.leetcode?.data.solved.hard ?? u.totals.hard,
  cf: u.platforms.codeforces?.data.rating ?? null, lcContest: u.platforms.leetcode?.data.contest?.rating ?? null,
  interview: u.breakdown.find((b) => b.key === "interviews")?.score ?? 0, aptitude: u.breakdown.find((b) => b.key === "aptitude")?.score ?? 0,
});

/** Match % = weighted blend of: topic depth (solved vs this company's per-topic need, scaled by tier), difficulty-weighted volume,
 *  hard-problem count and CF/LC contest rating (top tiers only), mock-interview score and aptitude (scaled by company importance). */
export function matchProfile(c: Company, p: Profile): Match {
  const t = TIERS[TIER[c.slug] ?? 3];
  const byTopic = new Map(p.topics.map((x) => [x.slug, x]));
  const focusTopics = Object.entries(c.focus).filter(([, w]) => w > 0).map(([slug, weight]) => {
    const have = byTopic.get(slug)?.total ?? 0, need = Math.round(weight * t.depth);
    return { slug, name: byTopic.get(slug)?.name ?? slug, weight, have, need, score: 100 * clamp01(have / need) };
  });
  const wsum = focusTopics.reduce((a, x) => a + x.weight, 0) || 1;
  const topic = focusTopics.reduce((a, x) => a + x.weight * x.score, 0) / wsum;
  const wtd = p.medium + 2 * p.hard + p.easy * 0.5, need = c.minSolved * (0.5 * c.mix[0] + c.mix[1] + 2 * c.mix[2]) / 100;
  const volume = 100 * clamp01(wtd / need);
  const hard = t.hard ? 100 * clamp01(p.hard / t.hard) : 100;
  const rate = (r: number | null, floor: number) => (r == null ? 0 : clamp01((r - floor) / (t.rating - floor)));
  const contest = t.rating ? 100 * (0.6 * rate(p.cf, 900) + 0.4 * rate(p.lcContest, 1200)) : 100;
  const wa = 0.2 * c.aptitude, wi = c.slug === "amazon" ? 0.14 : 0.1;
  const ws = [[0.45, topic], [0.12, volume], [t.hardW, hard], [t.ratingW, contest], [wi, p.interview], [wa, p.aptitude]] as const;
  const crit = Math.min(0.2, 0.07 * focusTopics.filter((x) => x.weight >= 5 && x.score < 25).length); // a near-zero core topic is an interview-ending hole
  const match = Math.round((ws.reduce((a, [w, v]) => a + w * v, 0) / ws.reduce((a, [w]) => a + w, 0)) * (1 - crit));
  const gaps = focusTopics.map((x) => ({ ...x, impact: Math.round((x.weight / wsum) * (100 - x.score) * 10) / 10 })).filter((x) => x.score < 70).sort((a, b) => b.impact - a.impact);
  const extras: Extra[] = [];
  if (t.hard && p.hard < t.hard) extras.push({ label: "Hard problems solved", have: p.hard, need: t.hard, unit: "" });
  if (t.rating && (p.cf ?? 0) < t.rating) extras.push({ label: "Codeforces rating", have: p.cf ?? 0, need: t.rating, unit: "" });
  if (t.rating && (p.lcContest ?? 0) < t.rating) extras.push({ label: "LeetCode contest rating", have: p.lcContest ?? 0, need: t.rating, unit: "" });
  if (p.interview < 60) extras.push({ label: "Mock interview score", have: Math.round(p.interview), need: 60, unit: "/100" });
  if (c.aptitude >= 0.5 && p.aptitude < 70) extras.push({ label: "Aptitude score", have: Math.round(p.aptitude), need: 70, unit: "/100" });
  return { match, topic: Math.round(topic), volume: Math.round(volume), aptitude: Math.round(p.aptitude), hard: Math.round(hard), contest: Math.round(contest), interview: Math.round(p.interview), focusTopics, gaps, extras };
}
export const matchCompany = (c: Company, u: Unified): Match => matchProfile(c, toProfile(u));

export const topicHref = (slug: string) => `/dsa/${slug}`;
export const leetcodeTagHref = (slug: string) => `https://leetcode.com/tag/${slug}/`;

export function fallbackPlan(c: Company, m: Match): string {
  const g = m.gaps.slice(0, 3).map((x) => x.name);
  const parts = [`You match ${c.name} at ${m.match}%.`];
  if (g.length) parts.push(`Week 1-2: close your biggest gaps (${g.join(", ")}) with 4-5 problems each, easy then medium.`);
  parts.push(`Week 3: practise ${c.name}-style mediums under a 45-minute timer${c.aptitude >= 0.6 ? " and add daily aptitude drills" : ""}.`);
  parts.push(`Week 4: run 2 mock interviews, review mistakes, and revisit weak topics. Target ${c.minSolved}+ solved overall (you are at the difficulty-weighted ${m.volume}% of that).`);
  return parts.join(" ");
}
