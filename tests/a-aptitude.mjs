import { admin, t, skip, ok, eq, get, act, mkUser, login } from "./lib.mjs";

const call = async (u, id, answers, taken) => { const r = await act("submitQuiz", u, [id, answers, taken], `/aptitude/${id}`); const m = r.text.match(/\{"score":[^\n]*\}/); return { status: r.status, text: r.text, res: m ? JSON.parse(m[0]) : null }; };

export default async function ({ u }) {
  const s = u.s1;
  const { data: quizzes } = await admin.from("quizzes").select("id,title,kind,time_limit_s,answer_key,questions").order("id");
  const q = quizzes.find((x) => x.kind !== "mock"); const key = q.answer_key; const n = key.length;
  const count = async (uid, qid) => (await admin.from("quiz_attempts").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("quiz_id", qid)).count;
  const txt = async (p, x) => (await get(p, x)).text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

  await t("APT-01", async () => { const x = await txt("/aptitude", s); for (const k of ["Mock test", "Quantitative", "Logical reasoning", "Verbal", "Not attempted yet"]) ok(x.includes(k), k); eq(quizzes.length, 10); ok(x.includes(q.title.split(":")[0]) || x.includes("Qs"), "quiz cards"); });
  await t("APT-02", async () => { const r = await get(`/aptitude/${q.id}`, s); eq(r.status, 200); const x = r.text.replace(/<[^>]+>/g, " "); ok(/the timer starts when you press Start/i.test(x) && x.includes(`${n} questions`) && x.includes("Start"), "start screen: " + x.replace(/\s+/g," ").slice(x.indexOf("questions") - 30, x.indexOf("questions") + 120)); ok(!/answer_key|"answer"/.test(r.text), "answer key in page payload"); });
  for (const id of ["03", "04", "05", "06", "07", "08", "12", "14"]) skip(`APT-${id}`, "client-side quiz UI/timer: browser check");
  await t("APT-15", async () => {
    const { error } = await s.sb.from("quizzes").select("answer_key").limit(1); ok(error, "answer_key readable by a student");
    const right = await call(s, q.id, key, 12); eq(right.res.score, n); eq(right.res.total, n); eq(right.res.key, key);
    const allWrong = await call(s, q.id, key.map((k) => (k + 1) % 4), 5); eq(allWrong.res.score, 0);
    const half = await call(s, q.id, key.map((k, i) => (i % 2 ? k : null)), 5); eq(half.res.score, Math.floor(n / 2));
    eq(await count(s.id, q.id), 3);
  });
  await t("APT-10", async () => { const { data } = await admin.from("quiz_attempts").select("score,total,time_taken_s").eq("user_id", s.id).eq("quiz_id", q.id).order("id"); eq([data[0].score, data[0].total, data[0].time_taken_s], [n, n, 12]); });
  await t("APT-11", async () => { const r = await call(s, q.id, key.map((k) => (k + 1) % 4), 1); eq(r.res.key, key, "result must include the key for review"); });
  skip("APT-09", "confirm-submit UI: browser check");
  await t("APT-13", async () => {
    const x = await mkUser("apt13"); const xu = await login(x.email);
    await Promise.all([call(xu, q.id, key, 1), call(xu, q.id, key, 1)]);
    const c = await count(x.id, q.id); if (c === 1) return "one row"; throw new Error(`low severity: SERVER INSERTS ${c} rows for 2 concurrent submits; de-duplication exists only in the client (sent ref), so a replayed request is stored twice (UI guard itself not verified here)`);
  });
  await t("APT-16", async () => { const x = await mkUser("apt16"); const xu = await login(x.email); const before = await count(x.id, q.id); const r = await call(xu, q.id, key.slice(1), 5); ok(r.res === null, "accepted a short answers array"); eq(await count(x.id, q.id), before); });
  await t("APT-17", async () => { const r = await get("/aptitude/99999999", s); ok(r.status === 404 || /NEXT_HTTP_ERROR_FALLBACK;404/.test(r.text), `${r.status}`); const a = await call(s, 99999999, [], 1); ok(a.res === null); });
  await t("APT-18", async () => {
    const x = await mkUser("apt18"); const xu = await login(x.email);
    await call(xu, q.id, key, 999999); await call(xu, q.id, key, -50);
    const { data } = await admin.from("quiz_attempts").select("time_taken_s").eq("user_id", x.id).order("id"); eq(data.map((d) => d.time_taken_s), [q.time_limit_s, 0]);
  });
  await t("APT-19", async () => { const r = await fetch(`${(await import("./lib.mjs")).BASE}/aptitude/${q.id}`, { method: "POST", redirect: "manual", headers: { "Next-Action": (await import("./lib.mjs")).actionId("submitQuiz"), "Content-Type": "text/plain" }, body: JSON.stringify([q.id, key, 1]) }); ok(r.status >= 300 && r.status < 400, `${r.status}`); });
  await t("APT-20", async () => {
    const x = await txt("/aptitude", s); ok(/attempts? · best 100% · last/.test(x), x.slice(x.indexOf("attempt") - 20, x.indexOf("attempt") + 60));
    ok(/\d+ practice actions/.test(await txt("/profile", s)) && Number((await txt("/profile", s)).match(/(\d+) practice actions/)[1]) >= 4, "heatmap");
    const d = await get("/dashboard", s); eq(d.status, 200); return "list + heatmap checked; dashboard quiz widgets are covered in DASH tests";
  });
}
