import { BASE, admin, t, skip, ok, eq, bad, get, form } from "./lib.mjs";
import { readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";

const prob = JSON.parse(readFileSync("content/problems.json", "utf8")).problems;
const arr = prob.find((p) => p.slug === "array-sum");
const SOL = {
  python: ["    pass", "    return sum(a)"],
  javascript: ["  // write your logic here and return the answer", "  return a.reduce((x, y) => x + y, 0);"],
  java: ["        return 0;", "        long s = 0; for (long x : a) s += x; return s;"],
  cpp: ["    return 0;", "    return accumulate(a.begin(), a.end(), 0LL);"],
};
const good = (l) => { ok(arr.starter_code[l].includes(SOL[l][0]), `starter marker missing for ${l}`); return arr.starter_code[l].replace(SOL[l][0], SOL[l][1]); };
const wrong = (l) => good(l).replace(SOL[l][1], SOL[l][1].replace(/(sum\(a\)|x, 0\)|return s;|0LL\))/, (m) => m.startsWith("return s") ? "return s + 1;" : m.replace(/\)$/, ") + 1")));
const api = (u, body, base = BASE) => fetch(base + "/api/run", { method: "POST", headers: { "Content-Type": "application/json", cookie: u.cookie }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, j: await r.json().catch(() => ({})) }));

export default async function ({ u, demo }) {
  const s = u.s1;
  await t("PRB-01", async () => { const r = await get("/problems", s); eq(r.status, 200); const n = new Set([...r.text.matchAll(/href="\/problems\/([a-z0-9-]+)"/g)].map((m) => m[1])).size; ok(r.text.includes("/107 solved"), "x/107 solved text"); ok(n >= 107, `${n} problem links`); });
  skip("PRB-02", "client-side filter: browser check"); skip("PRB-03", "client-side filter: browser check"); skip("PRB-04", "client-side filter: browser check"); skip("PRB-05", "client-side filter: browser check");
  skip("PRB-06", "client-side filter: browser check"); skip("PRB-07", "client-side: browser check"); skip("PRB-08", "client-side: browser check"); skip("PRB-09", "localStorage: browser check"); skip("PRB-10", "localStorage: browser check"); skip("PRB-11", "localStorage: browser check"); skip("PRB-12", "client-side: browser check");
  await t("PRB-13", async () => { const r = await get("/problems", s); const m = r.text.match(/Problem of the day[\s\S]{0,200}?<span class="font-medium">([^<]+)</); ok(m, "daily card"); const r2 = await get("/problems", u.s2); ok(r2.text.includes(m[1]), "same for another user"); return m[1]; });
  await t("PRB-14", async () => { const r = await get("/dsa", s); ok(r.text.includes("Problem roadmap") && r.text.includes("All problems") && r.text.includes("My solves from other sites")); });
  await t("PRB-15", async () => { const r = await get("/problems/array-sum", s); eq(r.status, 200); ok(r.text.includes(arr.title) && r.text.includes("Description") && r.text.includes("Submissions")); });
  await t("PRB-18", async () => { const r = await get("/problems/does-not-exist-zz", s); ok(r.status === 404 || /NEXT_HTTP_ERROR_FALLBACK;404/.test(r.text), `${r.status}`); return r.status === 404 ? "" : "HTTP 200 (streamed soft-404) but renders the not-found page with noindex"; });

  const { data: p } = await admin.from("problems").select("id").eq("slug", "array-sum").single();
  await t("PRB-17", async () => ok(/No submissions|no submissions/i.test((await get("/problems/array-sum?tab=submissions", s)).text), "empty state text"));
  await t("PRB-22", async () => {
    for (const l of ["python", "javascript", "java", "cpp"]) { const { status, j } = await api(s, { slug: "array-sum", language: l, code: good(l), mode: "run" }); eq(status, 200, l); eq(j.stdout.trim(), arr.sample_output, `${l} stdout`); eq(String(j.expected).trim(), arr.sample_output, `${l} expected`); }
  });
  await t("PRB-23", async () => { const { j } = await api(s, { slug: "array-sum", language: "python", code: "import sys\nprint(len(sys.stdin.read().split()))", mode: "run", input: "a b c" }); eq(j.stdout.trim(), "3"); eq(j.expected, undefined); });
  await t("PRB-24", async () => { const { j } = await api(s, { slug: "array-sum", language: "python", code: good("python"), mode: "run", input: "   " }); eq(j.stdout.trim(), arr.sample_output); ok(j.expected !== undefined); });
  await t("PRB-26", async () => { for (const l of ["python", "javascript", "java", "cpp"]) { const { j } = await api(s, { slug: "array-sum", language: l, code: good(l), mode: "submit" }); eq(j.status, "accepted", `${l}: ${JSON.stringify(j).slice(0, 200)}`); }
    const { data } = await admin.from("submissions").select("status,language").eq("user_id", s.id).eq("problem_id", p.id); eq(data.filter((x) => x.status === "accepted").length, 4); });
  await t("PRB-27", async () => {
    const { j } = await api(s, { slug: "array-sum", language: "python", code: arr.starter_code.python.replace(SOL.python[0], "    return sum(a) + 1"), mode: "submit" });
    eq(j.status, "wrong"); ok(Number.isInteger(j.firstDiffCase) && j.firstDiffCase >= 1, "firstDiffCase");
    const body = JSON.stringify(j); for (const tc of arr.tests.slice(0, 3)) ok(!body.includes(JSON.stringify(tc.expected_output ?? tc.output ?? "§§")), "leaked expected output");
    ok(!("expected" in j) || j.expected === undefined, "expected leaked on submit");
  });
  await t("PRB-28", async () => {
    const py = await api(s, { slug: "array-sum", language: "python", code: "def x(:\n", mode: "submit" }); eq(py.j.status, "error"); ok(/SyntaxError/.test(py.j.stderr), "python stderr");
    const js = await api(s, { slug: "array-sum", language: "javascript", code: "function (", mode: "submit" }); eq(js.j.status, "error");
  });
  await t("PRB-29", async () => {
    const jv = await api(s, { slug: "array-sum", language: "java", code: "public class Main { int x = ; }", mode: "submit" }); eq(jv.j.runStatus, "compile"); ok(jv.j.stderr.length > 0);
    const cp = await api(s, { slug: "array-sum", language: "cpp", code: "int main( { return 0 }", mode: "submit" }); eq(cp.j.runStatus, "compile");
  });
  await t("PRB-30", async () => { const t0 = Date.now(); const { j } = await api(s, { slug: "array-sum", language: "python", code: "while True: pass", mode: "submit" }); eq(j.status, "tle"); const dt = Date.now() - t0; ok(dt > 4500 && dt < 9000, `took ${dt}ms`); ok((await get("/login")).status === 200, "server unresponsive"); return `${dt} ms`; });
  await t("PRB-31", async () => { const { j } = await api(s, { slug: "array-sum", language: "python", code: "print('x'*300000)", mode: "run" }); ok(j.stdout.length <= 65536, `stdout ${j.stdout.length}`); });
  await t("PRB-32", async () => { const { j } = await api(s, { slug: "array-sum", language: "java", code: arr.starter_code.java.replace("public class Main", "public class Foo").replace("class Main", "class Foo"), mode: "submit" }); ok(j.status === "error", JSON.stringify(j).slice(0, 200)); });
  await t("PRB-33", async () => { const r = await api(s, { slug: "array-sum", language: "python", code: "#".repeat(20001), mode: "run" }); eq(r.status, 400); });
  await t("PRB-34", async () => { eq((await api(s, { slug: "array-sum", language: "ruby", code: "x", mode: "run" })).status, 400); eq((await api(s, { slug: "array-sum", language: "python", code: "x", mode: "debug" })).status, 400); });
  await t("PRB-35", async () => eq((await api(s, { slug: "zz-nope", language: "python", code: "x", mode: "run" })).status, 404));
  await t("PRB-36", async () => { const r = await fetch(BASE + "/api/run", { method: "POST", redirect: "manual", headers: { "Content-Type": "application/json" }, body: "{}" }); ok(r.status >= 300 && r.status < 400, `${r.status}`); });
  skip("PRB-37", "UI spinner state: browser check"); skip("PRB-38", "UI offline state: browser check");
  await t("PRB-16", async () => {
    await admin.from("submissions").insert({ user_id: u.s2.id, problem_id: p.id, language: "cpp", code: "x", status: "error" });
    const r = await get("/problems/array-sum?tab=submissions", s); ok(r.text.includes("Accepted") && r.text.includes("Wrong") || r.text.includes("Wrong Answer"), "own statuses");
    const { count } = await admin.from("submissions").select("id", { count: "exact", head: true }).eq("user_id", s.id).eq("problem_id", p.id); const rows = (r.text.match(/<tr/g) ?? []).length - 1; eq(rows, Math.min(count, 30), "rows == own submissions only");
  });
  await t("PRB-40", async () => { const before = readdirSync(tmpdir()).filter((x) => x.startsWith("run-")).length; await api(s, { slug: "array-sum", language: "java", code: good("java"), mode: "run" }); await api(s, { slug: "array-sum", language: "python", code: "x(", mode: "run" }); const after = readdirSync(tmpdir()).filter((x) => x.startsWith("run-")).length; ok(after <= before, `${before} -> ${after}`); });
  await t("PRB-39", async () => {
    const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3101"], { env: { ...process.env, RUNNER: "mock" }, stdio: "ignore" });
    try {
      for (let i = 0; i < 40; i++) { try { if ((await fetch("http://localhost:3101/login")).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
      const run = await api(s, { slug: "array-sum", language: "python", code: "x(", mode: "submit" }, "http://localhost:3101");
      eq(run.j.status, "accepted"); eq(run.j.mock, true);
    } finally { child.kill(); }
  });
  await t("PRB-41", async () => { ok(prob.length === 107, `${prob.length} problems`); for (const p of prob) { ok(p.tests.length > 0 && Object.keys(p.starter_code).length === 4, p.slug); } return "structure only (107 problems, 4 starters, tests present); reference solutions run via scripts/test-runner.ts"; });
}
