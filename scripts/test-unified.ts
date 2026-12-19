// node scripts/test-unified.ts: assert-based self-check of the pure unified-analytics helpers
import assert from "node:assert/strict";
import { CANON_TOPICS, canonTopic, mergeTagCounts, topicScore } from "../src/lib/analytics/topics.ts";

const cases: Record<string, string | null> = {
  "hash-table": "hashing", "dynamic-programming": "dp", "depth-first-search": "graphs", "breadth-first-search": "graphs", graph: "graphs", "union-find": "graphs",
  "topological-sort": "graphs", tree: "trees", "binary-tree": "trees", "binary-search-tree": "trees", "monotonic-stack": "stack-queue", "heap-priority-queue": "heap",
  dp: "dp", "dfs and similar": "graphs", dsu: "graphs", "constructive algorithms": "implementation", "brute force": "implementation", bitmasks: "bit-manipulation",
  "number theory": "number-theory", combinatorics: "math", sortings: "sorting", "two pointers": "two-pointers", "binary search": "binary-search", "Stacks & Queues": "stack-queue",
  database: null, concurrency: null,
};
for (const [tag, want] of Object.entries(cases)) assert.equal(canonTopic(tag), want, tag);
const slugs = new Set(CANON_TOPICS.map((t) => t.slug));
assert.equal(slugs.size, 21);
for (const tag of ["array", "string", "greedy", "geometry", "trie", "backtracking", "linked-list", "sliding-window", "bit-manipulation", "math", "implementation"]) assert.ok(canonTopic(tag), tag);
assert.ok(Object.values(cases).every((v) => v === null || slugs.has(v)));
assert.equal(topicScore(0), 0);
assert.ok(topicScore(25) === 32 && topicScore(50) === 54 && topicScore(150) === 90 && topicScore(1000) === 100);
assert.ok(topicScore(100) < 85, "strong students must not saturate at 100 solves");
assert.ok(topicScore(10) < topicScore(11));
assert.equal(canonTopic("*special"), "implementation");
assert.equal(canonTopic("string suffix structures"), "strings");
assert.equal(mergeTagCounts([72, 61]), 102.5);
assert.equal(mergeTagCounts([]), 0);
console.log("test-unified: ok");
