// Pure (no imports): tag -> canonical topic mapping and the topic score curve. Self-check: scripts/test-unified.ts
export const CANON_TOPICS: { slug: string; name: string }[] = [
  ["arrays", "Arrays"], ["strings", "Strings"], ["hashing", "Hashing"], ["two-pointers", "Two Pointers"], ["sliding-window", "Sliding Window"],
  ["stack-queue", "Stacks & Queues"], ["linked-list", "Linked List"], ["binary-search", "Binary Search"], ["sorting", "Sorting"], ["trees", "Trees"],
  ["graphs", "Graphs"], ["heap", "Heap"], ["greedy", "Greedy"], ["dp", "Dynamic Programming"], ["backtracking", "Backtracking"], ["tries", "Tries"],
  ["bit-manipulation", "Bit Manipulation"], ["math", "Math"], ["number-theory", "Number Theory"], ["geometry", "Geometry"], ["implementation", "Implementation"],
].map(([slug, name]) => ({ slug, name }));

const MAP: Record<string, string[]> = {
  arrays: ["array", "arrays", "matrix", "prefix-sum", "counting", "data-stream", "interval", "intervals"],
  strings: ["string", "strings", "string-matching", "suffix-array", "rolling-hash", "palindrome", "suffix-structures", "string-suffix-structures"],
  hashing: ["hash-table", "hashing", "hash-function", "hash-map", "hashmap"],
  "two-pointers": ["two-pointers", "two-pointer"],
  "sliding-window": ["sliding-window"],
  "stack-queue": ["stack", "stacks", "queue", "queues", "stacks-queues", "stack-queue", "monotonic-stack", "monotonic-queue", "data-structures", "deque"],
  "linked-list": ["linked-list", "linked-lists", "doubly-linked-list"],
  "binary-search": ["binary-search", "ternary-search", "binary-search-answer"],
  sorting: ["sorting", "sortings", "merge-sort", "bucket-sort", "radix-sort", "counting-sort", "sorting-intervals"],
  trees: ["tree", "trees", "binary-tree", "binary-search-tree", "segment-tree", "binary-indexed-tree", "ordered-set", "ordered-map"],
  graphs: ["graph", "graphs", "depth-first-search", "breadth-first-search", "dfs-and-similar", "union-find", "dsu", "topological-sort", "shortest-path", "shortest-paths", "flows", "graph-matchings", "2-sat", "minimum-spanning-tree", "strongly-connected-component", "eulerian-circuit", "biconnected-component"],
  heap: ["heap", "heaps", "heap-priority-queue", "priority-queue"],
  greedy: ["greedy"],
  dp: ["dp", "dynamic-programming", "memoization"],
  backtracking: ["backtracking", "recursion", "divide-and-conquer"],
  tries: ["trie", "tries"],
  "bit-manipulation": ["bit-manipulation", "bitmask", "bitmasks"],
  math: ["math", "combinatorics", "probabilities", "probability-and-statistics", "fft", "matrices", "mathematics", "math-bit-manipulation"],
  "number-theory": ["number-theory", "chinese-remainder-theorem"],
  geometry: ["geometry"],
  implementation: ["implementation", "simulation", "brute-force", "constructive-algorithms", "enumeration", "games", "game-theory", "interactive", "design", "brainteaser", "communication", "randomized", "expression-parsing", "schedules", "iterator", "quickselect", "special"],
};
const LOOKUP = new Map(Object.entries(MAP).flatMap(([canon, tags]) => tags.map((t) => [t, canon] as const)));

/** LeetCode tag slug, Codeforces tag or built-in topic slug/name -> canonical slug, or null when it has no DSA meaning (database, concurrency...). */
export function canonTopic(tag: string): string | null {
  const k = tag.trim().toLowerCase().replace(/[\s_&*]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  return LOOKUP.get(k) ?? null;
}

/** Diminishing returns, deliberately stingy so strong students still differ: 0 solved = 0, 25 = 32, 50 = 54, 100 = 78, 150 = 90. */
export const topicScore = (total: number, k = 65) => Math.round(100 * (1 - Math.exp(-Math.max(0, total) / k)));

/** Tags of one problem overlap (tree + binary-tree, dfs + bfs + graph), so several tags of one platform in the same topic count as max + half the rest, not the sum. */
export const mergeTagCounts = (counts: number[]) => { const m = Math.max(0, ...counts); return m + 0.5 * (counts.reduce((a, b) => a + b, 0) - m); };
/** Codeforces problems carry ~3 tags each and many are contest-hard, so a CF solve counts half in topic coverage. */
export const CF_TAG_WEIGHT = 0.5;
