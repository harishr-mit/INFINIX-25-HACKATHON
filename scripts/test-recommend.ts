// node scripts/test-recommend.ts: assert-based self-check of the problem bank and recommender
import assert from "node:assert/strict";
import { CANON_TOPICS } from "../src/lib/analytics/topics.ts";
import { BANK } from "../src/lib/problem-bank.ts";
import { recommend, targetDifficulty } from "../src/lib/recommend.ts";

const slugs = BANK.map((p) => p.slug);
assert.equal(new Set(slugs).size, slugs.length, "bank slugs unique");
for (const t of CANON_TOPICS) { const n = BANK.filter((p) => p.topic === t.slug).length; assert.ok(n >= 8 && n <= 15, `${t.slug} has ${n}`); }
assert.ok(BANK.every((p) => p.title && p.pattern && ["easy", "medium", "hard"].includes(p.difficulty) && /^[a-z0-9-]+$/.test(p.slug)));
assert.deepEqual([10, 30, 70, 71].map(targetDifficulty), ["easy", "medium", "medium", "hard"]);

const topics = CANON_TOPICS.map((t) => ({ ...t, score: t.slug === "graphs" ? 31 : t.slug === "dp" ? 80 : 60 }));
const r = recommend({ topics, solved: [{ title: "Number of Islands", slug: "number-of-islands" }], bank: BANK, builtin: [{ slug: "two-sum-bi", title: "Built", difficulty: "medium", topic: "graphs", done: false }], company: { name: "Amazon", focus: { graphs: 7, dp: 6, arrays: 8 } } });
assert.equal(r.next.length, 10);
assert.equal(new Set(r.next.map((x) => x.key)).size, 10, "no duplicate picks");
assert.equal(r.next[0].topic, "graphs", "weakest weighted topic first");
assert.ok(r.next.every((x) => ["graphs", "dp", "arrays"].includes(x.topic)), "company-ignored topics dropped");
assert.ok(!r.next.some((x) => x.key === "l:number-of-islands"), "solved problem skipped");
assert.equal(r.ladders.find((l) => l.topic === "graphs")!.items.find((i) => i.key === "l:number-of-islands")!.status, "done");
assert.ok(r.next[0].why.includes("Graphs is 31/100") && r.next[0].why.includes("Amazon weights it"), r.next[0].why);
assert.equal(r.next[0].source, "builtin", "built-in problem at target difficulty preferred");
assert.equal(new Set(r.daily.map((x) => x.topic)).size, r.daily.length);
assert.equal(recommend({ topics, solved: [], bank: BANK, builtin: [] }).next.length, 10, "works without company or built-ins");
console.log("recommend ok");
