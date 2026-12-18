import { admin, t, skip, ok, eq, bad, get, form, formHas, act, mkUser, login } from "./lib.mjs";
import * as csv from "../src/lib/csv.ts";

const imp = async (u, rows, platform = "LeetCode") => {
  const r = await act("importSolves", u, [rows, platform], "/log");
  const m = r.text.match(/\{"added":[^\n]*\}/); if (!m) throw new Error(`no result in response (${r.status}): ${r.text.slice(0, 160)}`);
  return JSON.parse(m[0]);
};
const rowsOf = async (u) => (await admin.from("manual_solves").select("*").eq("user_id", u.id).order("id").limit(5000)).data;
const byTitle = async (u, t) => (await admin.from("manual_solves").select("*").eq("user_id", u.id).eq("title", t).maybeSingle()).data;
const countLike = async (u, p) => (await admin.from("manual_solves").select("id", { count: "exact", head: true }).eq("user_id", u.id).like("title", p + "%")).count;

export default async function ({ u }) {
  const s = u.s1, s2 = u.s2;
  const { data: topics } = await admin.from("topics").select("id,slug,name").eq("area", "dsa").order("sort");
  const { data: probs } = await admin.from("problems").select("id,slug,topic_id,roadmap_step").order("roadmap_step");
  const T = topics[0]; const tp = probs.filter((p) => p.topic_id === T.id);
  const d = await mkUser("dsa"); const du = await login(d.email);
  const txt = async (path, x) => (await get(path, x)).text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const total = probs.length;

  await t("DSA-01", async () => { const x = await txt("/dsa", du); ok(new RegExp(`${T.name} 0/${tp.length}`).test(x), `topic row for ${T.name}: ${x.slice(x.indexOf(T.name), x.indexOf(T.name) + 40)}`); });
  await t("DSA-02", async () => { const x = await txt("/dsa", du); ok(new RegExp(`0/${total} built-in problems solved`).test(x) && /0 logged from other platforms/.test(x), x.match(/\d+\/\d+ built-in[^.]*/)?.[0]); });
  await admin.from("submissions").insert({ user_id: d.id, problem_id: tp[0].id, language: "python", code: "x", status: "accepted" });
  await t("DSA-03", async () => ok(new RegExp(`${T.name} 1/${tp.length}`).test(await txt("/dsa", du))));
  await admin.from("submissions").insert({ user_id: d.id, problem_id: tp[1].id, language: "python", code: "x", status: "wrong" });
  await t("DSA-04", async () => ok(new RegExp(`${T.name} 1/${tp.length}`).test(await txt("/dsa", du)), "count changed after a failed attempt"));
  await admin.from("submissions").insert({ user_id: d.id, problem_id: tp[0].id, language: "java", code: "x", status: "accepted" });
  await t("DSA-05", async () => ok(new RegExp(`${T.name} 1/${tp.length}`).test(await txt("/dsa", du)), "same problem counted twice"));
  await admin.from("manual_solves").insert({ user_id: d.id, title: "ZZ topic solve", topic_id: T.id });
  await t("DSA-06", async () => ok(/\(\+1 logged\)/.test(await txt("/dsa", du))));
  await t("DSA-07", async () => {
    const h = (await get(`/dsa/${T.slug}`, du)).text; eq((await get(`/dsa/${T.slug}`, du)).status, 200);
    const order = [...h.matchAll(/href="\/problems\/([a-z0-9-]+)"/g)].map((m) => m[1]); eq(order, tp.map((p) => p.slug), "roadmap order");
    ok((h.match(/class="[^"]*border-green-500 bg-green-500"/g) ?? []).length === 1, "exactly the solved step has a green dot");
  });
  await t("DSA-08", async () => { const h = (await get(`/dsa/${T.slug}`, du)).text; for (const p of tp) ok(h.includes(`href="/problems/${p.slug}"`), `no link for step ${p.roadmap_step}`); });
  await t("DSA-09", async () => { const r = await get("/dsa/bad-slug-zz", du); ok(r.status === 404 || /NEXT_HTTP_ERROR_FALLBACK;404/.test(r.text), `${r.status}`); });

  // ---- manual log
  const add = (x, over) => form("/log", x, (h) => h.includes('name="platform"') && h.includes('name="topic_id"') && !h.includes("orig_date"), over);
  const L = await mkUser("log"); const lu = await login(L.email);
  await t("LOG-11", async () => ok((await txt("/log", lu)).includes("Nothing logged yet.")));
  await t("LOG-01", async () => { await add(lu, { title: "ZZ only title" }); const r = (await rowsOf(lu)).find((x) => x.title === "ZZ only title"); ok(r && r.url === null && r.solved_at.slice(0, 10) === new Date().toISOString().slice(0, 10), JSON.stringify(r)); });
  await t("LOG-02", async () => { await add(lu, { title: "ZZ full", url: "https://leetcode.com/problems/zz", platform: "LeetCode", topic_id: String(T.id), difficulty: "hard" }); const r = (await rowsOf(lu)).find((x) => x.title === "ZZ full"); eq([r.url, r.platform, r.topic_id, r.difficulty], ["https://leetcode.com/problems/zz", "LeetCode", T.id, "hard"]); const x = await txt("/log", lu); ok(x.includes("ZZ full") && x.includes("LeetCode") && x.includes("hard")); });
  await t("LOG-03", async () => { const n = (await rowsOf(lu)).length; await add(lu, { title: "   " }); eq((await rowsOf(lu)).length, n); });
  await t("LOG-04", async () => { await add(lu, { title: "ZZ js url", url: "javascript:alert(1)" }); const r = (await rowsOf(lu)).find((x) => x.title === "ZZ js url"); ok(r.url === null || /^https?:/.test(r.url), `add stored url=${JSON.stringify(r.url)}: the add form action does not validate the scheme (update and import do)`); });
  const first = (await rowsOf(lu)).find((x) => x.title === "ZZ full");
  const upd = (x, over) => form("/log", x, formHas("orig_date", "title"), over);
  await t("LOG-05", async () => {
    await form("/log", lu, (h) => h.includes(`value="${first.id}"`) && h.includes("orig_date"), { title: "ZZ edited", url: "https://x.example/p", platform: "GFG", difficulty: "easy", topic_id: "" });
    const r = (await rowsOf(lu)).find((x) => x.id === first.id); eq([r.title, r.url, r.platform, r.difficulty, r.topic_id], ["ZZ edited", "https://x.example/p", "GFG", "easy", null]);
  });
  await t("LOG-06", async () => { await form("/log", lu, (h) => h.includes(`value="${first.id}"`) && h.includes("orig_date"), { date: "2026-01-05" }); eq((await rowsOf(lu)).find((x) => x.id === first.id).solved_at.slice(0, 19), "2026-01-05T12:00:00"); });
  await t("LOG-07", async () => {
    await admin.from("manual_solves").update({ solved_at: "2026-02-03T08:15:00Z" }).eq("id", first.id);
    await form("/log", lu, (h) => h.includes(`value="${first.id}"`) && h.includes("orig_date"), { title: "ZZ edited2", date: "2026-02-03" });
    eq((await rowsOf(lu)).find((x) => x.id === first.id).solved_at.slice(0, 19), "2026-02-03T08:15:00", "timestamp changed though day did not");
  });
  await t("LOG-08", async () => { await form("/log", lu, (h) => h.includes(`value="${first.id}"`) && !h.includes("orig_date")); ok(!(await rowsOf(lu)).some((x) => x.id === first.id), "row not deleted"); return "server action only; confirm dialog Cancel path is a browser check"; });
  await t("LOG-09", async () => {
    await admin.from("manual_solves").insert({ user_id: s2.id, title: "ZZ s2 own" }); const mine = (await rowsOf(s2)).at(-1);
    const victim = (await rowsOf(lu)).find((x) => x.title === "ZZ only title");
    await form("/log", s2, (h) => h.includes(`value="${mine.id}"`) && h.includes("orig_date"), { id: String(victim.id), title: "HACKED" });
    await form("/log", s2, (h) => h.includes(`value="${mine.id}"`) && !h.includes("orig_date"), { id: String(victim.id) });
    const v = (await rowsOf(lu)).find((x) => x.id === victim.id); ok(v && v.title === "ZZ only title", "other user's row changed/deleted");
  });
  await t("LOG-10", async () => {
    await admin.from("manual_solves").insert(Array.from({ length: 55 }, (_, i) => ({ user_id: d.id, title: `ZZ bulk ${String(i).padStart(2, "0")}`, solved_at: new Date(Date.UTC(2026, 5, 1) + i * 86400000).toISOString() })));
    const h = (await get("/log", du)).text; const titles = [...h.matchAll(/ZZ bulk (\d\d)/g)].map((m) => m[1]).filter((v, i, a) => a.indexOf(v) === i);
    eq(titles.length, 49, "cap of 50 rows total (49 bulk + the newer topic solve)"); eq(titles[0], "54", "newest first");
  });
  await t("LOG-12", async () => { const before = (await txt("/profile", lu)).match(/(\d+) practice actions/)[1]; await add(lu, { title: "ZZ counts" }); const after = (await txt("/profile", lu)).match(/(\d+) practice actions/)[1]; eq(Number(after), Number(before) + 1); });

  // ---- CSV import (server action called like the browser does; pure helpers imported from src/lib/csv.ts)
  const C = await mkUser("csv"); const cu = await login(C.email);
  await t("CSV-01", async () => { const m = csv.guessMapping(["Title", "Difficulty", "Topic Tags", "URL", "Date", "Status"]); eq(Object.entries(m).sort(), Object.entries({ title: 0, difficulty: 1, topic: 2, url: 3, date: 4, status: 5 }).sort()); });
  skip("CSV-02", "UI mapping selects: browser check");
  await t("CSV-03", async () => { const r = await imp(cu, [{ title: "ZZ No Platform" }], "LeetCode"); eq(r.added, 1); eq((await rowsOf(cu))[0].platform, "LeetCode"); });
  await t("CSV-04", async () => { const r = await imp(cu, [{ title: "ZZ A", url: "https://lc.com/a", topic: "Array" }, { title: "ZZ B", url: "https://lc.com/b", topic: "Unknown tag" }, { title: "ZZ No Platform" }]); eq(r, { added: 2, duplicates: 1, noTopic: 1 }); });
  await t("CSV-05", async () => { const r = await imp(cu, [{ title: "ZZ A", url: "https://lc.com/a" }, { title: "ZZ B", url: "https://lc.com/b" }]); eq([r.added, r.duplicates], [0, 2]); });
  await t("CSV-06", async () => { const r = await imp(cu, [{ title: "other", url: "HTTPS://LC.COM/A/" }]); eq([r.added, r.duplicates], [0, 1]); });
  await t("CSV-07", async () => { const r = await imp(cu, [{ title: "zz no platform", platform: "leetcode" }]); eq([r.added, r.duplicates], [0, 1]); });
  await t("CSV-08", async () => { const ok_ = ["Accepted", "solved", "AC", "ok", "yes", "TRUE", "done", "1"].every(csv.isSolved), no = ["Wrong Answer", "TLE", "", "Runtime Error", "10"].every((v) => !csv.isSolved(v)); ok(ok_ && no, `isSolved: yes=${ok_} no=${no}`); return "filter is client-side (importer.tsx) using isSolved"; });
  await t("CSV-09", async () => eq(["Easy", "E", "hard", "H", "x", "Medium"].map(csv.normDifficulty), ["easy", "easy", "hard", "hard", null, "medium"]));
  await t("CSV-10", async () => {
    const f = csv.normDate; ok(f("2025-03-04")?.startsWith("2025-03-04")); ok(f("1700000000")?.startsWith("2023-11-14")); ok(f("1700000000000")?.startsWith("2023-11-14")); ok(f("garbage") === null); ok(f("2099-01-01") === null, "future date accepted"); ok(f("") === null);
    const r = await imp(cu, [{ title: "ZZ dated", date: "1700000000" }]); eq(r.added, 1); ok((await byTitle(cu, "ZZ dated")).solved_at.startsWith("2023-11-14"));
    ok(f("12/03/2025") !== null, "12/03/2025 not parsed"); return `"12/03/2025" parses as ${f("12/03/2025")?.slice(0, 10)} (US month/day; ambiguous)`;
  });
  await t("CSV-11", async () => { const tp_ = topics; ok(csv.matchTopic("Array, Hash Table", tp_) === tp_.find((x) => x.slug === "arrays")?.id, "Array first"); ok(csv.matchTopic("Graph; Tree", tp_) === null); ok(csv.matchTopic("hash table", tp_) === tp_.find((x) => x.slug === "hashing")?.id); });
  await t("CSV-12", async () => {
    eq(csv.parseCsv('﻿a,b\r\n"x,1","he said ""hi"""\r\n\r\n"multi\nline",z\n'), [["a", "b"], ["x,1", 'he said "hi"'], ["multi\nline", "z"]]);
    eq(csv.parseCsv("a,b"), [["a", "b"]]); eq(csv.parseCsv(""), []);
  });
  await t("CSV-13", async () => { const r = await imp(cu, Array.from({ length: 2001 }, (_, i) => ({ title: `ZZ big ${i}` }))); ok(/Max 2000/.test(r.error), JSON.stringify(r)); eq(await countLike(cu, "ZZ big"), 0); });
  await t("CSV-14", async () => { const r = await imp(cu, Array.from({ length: 1200 }, (_, i) => ({ title: `ZZ chunk ${i}`, url: `https://x.example/${i}` }))); eq(r.added, 1200); eq(await countLike(cu, "ZZ chunk"), 1200); });
  await t("CSV-15", async () => { const r = await fetch(`${(await import("./lib.mjs")).BASE}/log`, { method: "POST", redirect: "manual", headers: { "Next-Action": "00", "Content-Type": "text/plain" }, body: "[[],\"x\"]" }); ok(r.status >= 300 && r.status < 400, `${r.status}`); return "signed-out POST is redirected to /login by the proxy before reaching the action"; });
  skip("CSV-16", "file chooser: browser check");
  await t("CSV-17", async () => { const r = await imp(cu, [{ title: "ZZ evil", url: "javascript:alert(1)" }, { title: "ZZ data", url: "data:text/html,x" }]); eq(r.added, 2); for (const n of ["ZZ evil", "ZZ data"]) eq((await byTitle(cu, n)).url, null); });
}
