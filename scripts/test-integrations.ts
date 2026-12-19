/* eslint-disable @typescript-eslint/no-explicit-any */
// node --env-file=.env.local scripts/test-integrations.ts [--write]
// Fetches live for every demo handle, prints a summary line each; --write saves normalized snapshots to src/lib/integrations/fixtures/.
import assert from "node:assert/strict";
import fs from "node:fs";
import { DEMO } from "./demo-handles.ts";
import { getLeetCode } from "../src/lib/integrations/leetcode.ts";
import { getCodeforces } from "../src/lib/integrations/codeforces.ts";
import { getGitHub } from "../src/lib/integrations/github-stats.ts";
import { fixturePath } from "../src/lib/integrations/util.ts";
import { askGemini } from "../src/lib/ai/gemini.ts";

const write = process.argv.includes("--write");
const fns = { leetcode: getLeetCode, codeforces: getCodeforces, github: getGitHub } as const;
const line = (p: string, d: any) =>
  p === "leetcode" ? `${d.solved.all} solved (${d.solved.easy}/${d.solved.medium}/${d.solved.hard}) contest ${d.contest?.rating ?? "-"} tags ${d.tags.length} days ${d.calendar.length} recentAc ${d.recentAc.length}`
  : p === "codeforces" ? `rating ${d.rating}/${d.maxRating} ${d.rank} solved ${d.solved} contests ${d.contests} tags ${d.solvedByTag.length} days ${d.totalActiveDays}`
  : `${d.repos.length} repos ${d.stars}* langs ${d.languages.length} contrib ${d.contributions?.total ?? "n/a"} cal ${d.calendar.length} days`;

for (const [name, hs] of Object.entries(DEMO)) {
  for (const [p, fn] of Object.entries(fns)) {
    const h = hs[p as keyof typeof hs];
    const r = await fn(h);
    if (!r) { console.log(`FAIL ${name} ${p}/${h}: null`); process.exitCode = 1; continue; }
    console.log(`${r.source.toUpperCase().padEnd(7)} ${name.padEnd(6)} ${p}/${h}: ${line(p, r.data)}`);
    if (write && r.source === "live") fs.writeFileSync(fixturePath(p, h), JSON.stringify(r, null, 1));
    assert.ok(r.data.calendar.length >= 0);
    if (p === "codeforces") await new Promise((ok) => setTimeout(ok, 700)); // be polite to the CF rate limit
  }
}
const g = await askGemini('Reply with JSON {"ok":true}', { json: true });
console.log("gemini:", g === null ? "NULL (failed)" : g.slice(0, 80));
if (g === null) process.exitCode = 1;
