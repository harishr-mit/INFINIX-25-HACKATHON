// node scripts/test-companies.ts — assert-based self-check of the company match calibration (pure, no network)
import assert from "node:assert/strict";
import { COMPANIES, matchProfile, type Profile } from "../src/lib/companies.ts";

const mk = (per: Record<string, number>, rest: number): Profile["topics"] =>
  ["arrays", "strings", "hashing", "two-pointers", "sliding-window", "stack-queue", "linked-list", "binary-search", "sorting", "trees", "graphs", "heap", "greedy", "dp", "backtracking", "tries", "bit-manipulation", "math", "number-theory", "geometry", "implementation"]
    .map((slug) => ({ slug, total: per[slug] ?? rest }));
// aarav-like (LC 960 solved, 154 hard, CF 1904): strong overall, but heap/tries/geometry/backtracking/linked-list are thin
const strong: Profile = { topics: mk({ arrays: 616, strings: 287, hashing: 214, "linked-list": 36, "binary-search": 181, trees: 150, graphs: 263, heap: 0, greedy: 412, dp: 295, backtracking: 71, tries: 9, "bit-manipulation": 117, math: 482, "number-theory": 79, geometry: 11, implementation: 430, sorting: 228, "stack-queue": 159 }, 100), easy: 964, medium: 999, hard: 154, cf: 1904, lcContest: 1701, interview: 78, aptitude: 78 };
// vikram-like (161 LC solved, CF 1049)
const weak: Profile = { topics: mk({ arrays: 91, strings: 34, hashing: 27, "stack-queue": 36, "linked-list": 16, "binary-search": 20, sorting: 27, trees: 26, graphs: 39, heap: 0, greedy: 22, dp: 25, backtracking: 9, tries: 1, "bit-manipulation": 4, math: 37, "number-theory": 3, geometry: 1, implementation: 30 }, 10), easy: 138, medium: 97, hard: 13, cf: 1049, lcContest: 1402, interview: 52, aptitude: 51 };

const row = (p: Profile) => Object.fromEntries(COMPANIES.map((c) => [c.slug, matchProfile(c, p).match]));
const s = row(strong), w = row(weak);
console.log("strong", s); console.log("weak  ", w);
const sv = Object.values(s), wv = Object.values(w);
assert.ok(Math.min(...sv) >= 55 && Math.max(...sv) <= 92, "strong profile should land in ~55-90");
assert.ok(Math.max(...sv) - Math.min(...sv) >= 20, "strong profile needs a real spread");
assert.ok(Math.min(...wv) >= 5 && Math.max(...wv) <= 52, "weak profile should land in ~15-50");
assert.ok(s.google < s["tcs-digital"] && s.uber < s.oracle, "top-tier bar must be higher than low-tier for the same student");
for (const c of COMPANIES) assert.ok(s[c.slug] > w[c.slug], `${c.slug}: strong beats weak`);
assert.ok(matchProfile(COMPANIES.find((c) => c.slug === "google")!, strong).gaps.some((g) => g.slug === "heap"), "heap=0 must show as a Google gap");
console.log("ok");
