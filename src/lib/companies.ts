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

export type Gap = { slug: string; name: string; weight: number; score: number; impact: number };
export type Match = { match: number; topic: number; volume: number; aptitude: number; focusTopics: { slug: string; name: string; weight: number; score: number }[]; gaps: Gap[] };

/** Match % = topic coverage weighted by company focus (60%) + volume vs suggested solved (25%) + aptitude, scaled by importance (15%). */
export function matchCompany(c: Company, u: Unified): Match {
  const byTopic = new Map(u.topics.map((t) => [t.slug, t]));
  const focusTopics = Object.entries(c.focus).filter(([, w]) => w > 0).map(([slug, weight]) => ({ slug, name: byTopic.get(slug)?.name ?? slug, weight, score: byTopic.get(slug)?.score ?? 0 }));
  const wsum = focusTopics.reduce((a, t) => a + t.weight, 0) || 1;
  const topic = focusTopics.reduce((a, t) => a + t.weight * t.score, 0) / wsum;
  const hardish = u.totals.medium + 2 * u.totals.hard + u.totals.easy * 0.5; // difficulty-weighted volume
  const volume = Math.min(100, (hardish / (c.minSolved * (0.5 * c.mix[0] + c.mix[1] + 2 * c.mix[2]) / 100)) * 100);
  const apt = u.breakdown.find((b) => b.key === "aptitude")?.score ?? 0;
  const wa = 0.15 * (0.3 + 0.7 * c.aptitude);
  const match = Math.round((0.6 * topic + 0.25 * volume + wa * apt) / (0.85 + wa));
  const gaps = focusTopics.map((t) => ({ ...t, impact: Math.round((t.weight / wsum) * (100 - t.score) * 10) / 10 })).filter((t) => t.score < 60).sort((a, b) => b.impact - a.impact);
  return { match, topic: Math.round(topic), volume: Math.round(volume), aptitude: Math.round(apt), focusTopics, gaps };
}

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
