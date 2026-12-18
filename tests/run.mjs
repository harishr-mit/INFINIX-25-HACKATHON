// node --env-file=.env.local tests/run.mjs [area ...]   (BASE_URL defaults to http://localhost:3100; start `next start -p 3100` first)
// Runs every scriptable (A) test as throwaway users and writes tests/results.json. Demo accounts are used read-only.
import { writeFileSync, existsSync, readFileSync } from "node:fs";
import * as L from "./lib.mjs";

const only = process.argv.slice(2);
const areas = ["auth", "profile", "problems", "dsa", "aptitude", "interviews", "experiences", "goals", "projects", "dashboard", "admin", "security"];
const ctx = { L };
if (only[0] === "--sweep") { console.log("sweeping", await L.sweep()); console.log(JSON.stringify(await L.cleanup())); process.exit(0); }
try {
  const mk = (k, p) => L.mkUser(k, p);
  const [s1, s2, ip, ip2, pd, ad] = await Promise.all([
    mk("s1", { full_name: "ZZ Student One", college: "ZZ College", branch: "CSE", year: 3, cgpa: 8.1, target_roles: ["SDE"] }),
    mk("s2", { full_name: "ZZ Student Two", college: "ZZ College", branch: "ECE", year: 2 }),
    mk("ip", { full_name: "ZZ Interviewer", role: "interviewer", interviewer_status: "approved" }),
    mk("ip2", { full_name: "ZZ Interviewer Two", role: "interviewer", interviewer_status: "approved" }),
    mk("pd", { full_name: "ZZ Pending", interviewer_status: "pending" }),
    mk("ad", { full_name: "ZZ Admin", role: "admin", interviewer_status: "approved" }),
  ]);
  ctx.u = {};
  for (const [k, v] of Object.entries({ s1, s2, ip, ip2, pd, ad })) ctx.u[k] = await L.login(v.email);
  ctx.demo = {};
  for (const k of ["aarav", "vikram", "priya"]) ctx.demo[k] = await L.login(`${k}@placeprep.demo`, "demo-pass-123");
  for (const a of areas) {
    if (only.length && !only.includes(a)) continue;
    if (!existsSync(new URL(`./a-${a}.mjs`, import.meta.url))) continue;
    console.log(`\n=== ${a}`);
    try { await (await import(`./a-${a}.mjs`)).default(ctx); } catch (e) { console.log(`AREA CRASH ${a}: ${e.stack}`); L.results[`CRASH-${a}`] = { r: "F", note: String(e.message).slice(0, 300) }; }
  }
} finally {
  const left = await L.cleanup();
  console.log(`\ncleanup: ${L.created.length} users deleted, leftovers removed: ${JSON.stringify(left)}`);
  const file = new URL("./results.json", import.meta.url);
  const prev = existsSync(file) && only.length ? JSON.parse(readFileSync(file, "utf8")) : {};
  writeFileSync(file, JSON.stringify({ ...prev, ...L.results }, null, 1));
  const v = Object.values(L.results);
  console.log(`P ${v.filter((x) => x.r === "P").length}  F ${v.filter((x) => x.r === "F").length}  - ${v.filter((x) => x.r === "-").length}`);
}
