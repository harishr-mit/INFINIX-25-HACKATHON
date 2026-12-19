import { admin, t, skip, ok, eq, get, form, formHas, mkUser, login } from "./lib.mjs";

const RUB = { problem_solving: "5", communication: "4", code_quality: "3", technical_depth: "4", confidence: "4" };
export default async function ({ u }) {
  const { s1, s2, ip, ip2, pd } = u;
  const txt = async (p, x) => (await get(p, x)).text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const row = async (id) => (await admin.from("interview_requests").select("*").eq("id", id).single()).data;
  const notes = async (uid, title) => (await admin.from("notifications").select("*").eq("user_id", uid).eq("title", title)).data;
  const mkReq = async (student, extra = {}) => (await admin.from("interview_requests").insert({ student_id: student.id, type: "dsa", topics: ["Arrays"], ...extra }).select("*").single()).data;
  const sched = (student, interviewer, type = "dsa") => mkReq(student, { type, status: "scheduled", interviewer_id: interviewer.id, scheduled_at: new Date(Date.now() + 864e5).toISOString(), meet_link: "https://meet.example/zz" });
  const post = (x) => form("/interviews", x, formHas("type", "topics", "slots"), x.over);
  const create = async (x, over) => { await form("/interviews", x, formHas("type", "topics", "slots"), over); const { data } = await admin.from("interview_requests").select("*").eq("student_id", x.id).order("id", { ascending: false }).limit(1); return data[0]; };
  const accept = (id, x, over, postAs) => form(`/interviews/${id}`, x, formHas("scheduled_at", "meet_link"), over, postAs);
  const score = (id, x, over) => form(`/interviews/${id}`, x, formHas("problem_solving", "notes"), { ...RUB, ...over });

  await t("INT-01", async () => { const x = await txt("/interviews", s1); for (const k of ["Request a practice interview", "My requests", "Become an interviewer", "No requests yet"]) ok(x.includes(k), k); });
  let r1;
  await t("INT-02", async () => { r1 = await create(s1, { type: "dsa", topics: "Arrays, DBMS", slots: "evenings" }); eq([r1.status, r1.topics, r1.preferred_slots], ["open", ["Arrays", "DBMS"], "evenings"]); ok((await txt("/interviews", s1)).includes("Arrays, DBMS")); });
  await t("INT-03", async () => { const n = (await admin.from("interview_requests").select("id", { count: "exact", head: true }).eq("student_id", s1.id)).count; await form("/interviews", s1, formHas("type", "topics", "slots"), { type: "bogus" }); eq((await admin.from("interview_requests").select("id", { count: "exact", head: true }).eq("student_id", s1.id)).count, n); });
  await t("INT-04", async () => { const r = await create(s1, { type: "hr", topics: Array.from({ length: 10 }, (_, i) => `t${i}`).join(","), slots: "x".repeat(400) }); eq(r.topics.length, 8); eq(r.preferred_slots.length, 300); });
  await t("INT-05", async () => { const r = await create(s1, { type: "core_cs", topics: "", slots: "" }); ok((await txt("/interviews", s1)).includes("any topics")); });
  await t("INT-06", async () => { await form(`/interviews/${r1.id}`, s1, formHas("type", "topics", "slots"), { type: "hr", topics: "OS", slots: "mornings" }); eq([(await row(r1.id)).type, (await row(r1.id)).topics, (await row(r1.id)).preferred_slots], ["hr", ["OS"], "mornings"]); });
  await t("INT-08", async () => {
    const mine = await create(s2, { type: "dsa", topics: "A", slots: "s2" });
    await form(`/interviews/${mine.id}`, s2, formHas("type", "topics", "slots"), { id: String(r1.id), type: "dsa", topics: "HACK" });
    ok(!(await row(r1.id)).topics.includes("HACK"), "other student's request changed");
  });
  await t("INT-09", async () => { const x = await txt("/interviews", ip); for (const k of ["Interview board", "open", "Interviews I take", "My own practice interviews"]) ok(x.includes(k), k); });
  await t("INT-10", async () => {
    const own = await create(ip, { type: "dsa", topics: "own", slots: "" });
    const h = (await get("/interviews", ip)).text; const shown = (h.match(/Review &amp; accept/g) ?? []).length;
    const { count } = await admin.from("interview_requests").select("id", { count: "exact", head: true }).eq("status", "open").neq("student_id", ip.id); eq(shown, count, "board count vs open requests of others");
    ok(!new RegExp(`href="/interviews/${own.id}"[^>]*>[\\s\\S]{0,200}Review`).test(h), "own request on board");
  });
  await t("INT-11", async () => { const x = await txt("/interviews", ip); ok(x.includes("from ZZ Student One"), "student name"); ok(!x.includes("ZZ College") && !x.includes(s1.email), "extra personal data on the list"); });
  await t("INT-12", async () => { const r = await get(`/interviews/${r1.id}`, ip); const x = r.text.replace(/<[^>]+>/g, " "); ok(x.includes("Accept and schedule") && x.includes("ZZ College") && x.includes("CSE") && x.includes("SDE"), "candidate background / form"); });
  const when = "2026-12-30T10:00";
  await t("INT-13", async () => {
    await accept(r1.id, ip, { scheduled_at: when, meet_link: "https://meet.example/abc" });
    const r = await row(r1.id); eq([r.status, r.interviewer_id, r.meet_link], ["scheduled", ip.id, "https://meet.example/abc"]); ok(r.scheduled_at);
    const x = await txt(`/interviews/${r1.id}`, s1); ok(x.includes("ZZ Interviewer") && x.includes("https://meet.example/abc"));
  });
  await t("INT-19", async () => { const n = await notes(s1.id, "Interview scheduled"); eq(n.length, 1); ok(/^ZZ Interviewer will take your (DSA|HR) mock interview on /.test(n[0].body) && n[0].link === `/interviews/${r1.id}`, n[0].body); });
  await t("INT-07", async () => { await form(`/interviews/${r1.id}`, s1, formHas("type", "topics", "slots"), { type: "dsa", topics: "late" }).catch(() => null); ok(!(await row(r1.id)).topics.includes("late"), "edited after scheduling"); return "edit form is hidden after scheduling; crafted POST ignored"; });
  await t("INT-14", async () => {
    for (const link of ["ftp://x.example", "javascript:alert(1)", ""]) { const r = await create(s1, { type: "dsa", topics: "bad link", slots: "" }); await accept(r.id, ip, { scheduled_at: when, meet_link: link }); eq((await row(r.id)).status, "open", `link ${JSON.stringify(link)}`); }
  });
  await t("INT-15", async () => { const r = await create(s1, { type: "dsa", topics: "bad date", slots: "" }); await accept(r.id, ip, { scheduled_at: "not-a-date", meet_link: "https://meet.example/x" }); eq((await row(r.id)).status, "open"); });
  await t("INT-16", async () => {
    const r = await create(s2, { type: "dsa", topics: "race", slots: "" });
    await Promise.all([accept(r.id, ip, { scheduled_at: when, meet_link: "https://meet.example/ip" }), accept(r.id, ip2, { scheduled_at: when, meet_link: "https://meet.example/ip2" })]);
    const x = await row(r.id); eq(x.status, "scheduled"); ok([ip.id, ip2.id].includes(x.interviewer_id)); eq((await notes(s2.id, "Interview scheduled")).length, 1, "notifications");
  });
  await t("INT-17", async () => {
    const own = await create(ip, { type: "dsa", topics: "mine", slots: "" }); const other = await create(s2, { type: "dsa", topics: "o", slots: "" });
    await form(`/interviews/${other.id}`, ip, formHas("scheduled_at", "meet_link"), { id: String(own.id), scheduled_at: when, meet_link: "https://meet.example/self" }); eq((await row(own.id)).status, "open");
  });
  await t("INT-18", async () => {
    const r = await create(s1, { type: "dsa", topics: "gate", slots: "" });
    await accept(r.id, ip, { scheduled_at: when, meet_link: "https://meet.example/pd" }, pd); eq((await row(r.id)).status, "open", "pending user accepted");
    await accept(r.id, ip, { scheduled_at: when, meet_link: "https://meet.example/s2" }, s2); eq((await row(r.id)).status, "open", "plain student accepted");
  });
  // scoring
  await t("INT-20", async () => {
    const r = await sched(s1, ip, "hr");
    ok((await txt(`/interviews/${r.id}`, ip)).includes("Score the interview"), "assigned interviewer sees form");
    ok(!(await txt(`/interviews/${r.id}`, s1)).includes("Score the interview"), "student sees score form");
    const o = await get(`/interviews/${r.id}`, ip2); ok(!o.text.includes("Score the interview"), "other interviewer sees score form");
  });
  await t("INT-25", async () => {
    const r = await sched(s1, ip, "hr"); const h = (await get(`/interviews/${r.id}`, ip)).text;
    const shown = [...h.matchAll(/name="tq"[^>]*value="([^"]*)"/g)].length; const { count } = await admin.from("question_templates").select("id", { count: "exact", head: true }).eq("type", "hr"); eq(shown, count, "template questions for hr");
  });
  let sc;
  await t("INT-21", async () => {
    sc = await sched(s1, ip, "dsa"); const { data: tpl } = await admin.from("question_templates").select("question").eq("type", "dsa").limit(2);
    await score(sc.id, ip, { tq: tpl.map((q) => q.question), extra: "my own q1\nmy own q2", notes: "Good job" });
    eq((await row(sc.id)).status, "completed"); const { data } = await admin.from("interview_scores").select("*").eq("request_id", sc.id).single(); eq(Object.entries(data.rubric).sort(), Object.entries({ problem_solving: 5, communication: 4, code_quality: 3, technical_depth: 4, confidence: 4 }).sort()); eq(data.questions.length, 4); eq(data.notes, "Good job");
    ok((await txt(`/interviews/${sc.id}`, s1)).includes("Result: 4.0/5"), "avg shown");
  });
  await t("INT-27", async () => { const x = await txt(`/interviews/${sc.id}`, s1); ok(x.includes("Problem solving 5/5") && x.includes("Feedback: Good job") && x.includes("my own q1"), "result card"); eq((await notes(s1.id, "Interview scored")).length, 1); });
  await t("INT-22", async () => { const r = await sched(s1, ip); await score(r.id, ip, { code_quality: "" }); eq((await row(r.id)).status, "scheduled"); });
  await t("INT-23", async () => { for (const v of ["0", "6", "2.5", "abc"]) { const r = await sched(s1, ip); await score(r.id, ip, { confidence: v }); eq((await row(r.id)).status, "scheduled", `value ${v}`); } });
  await t("INT-24", async () => { const r = await sched(s1, ip); await score(r.id, ip, { extra: Array.from({ length: 40 }, (_, i) => `q${i}`).join("\n"), notes: "n".repeat(2500) }); const { data } = await admin.from("interview_scores").select("*").eq("request_id", r.id).single(); eq(data.questions.length, 30); eq(data.notes.length, 2000); });
  await t("INT-26", async () => { const before = (await notes(s1.id, "Interview scored")).length; const spare = await sched(s2, ip); await form(`/interviews/${spare.id}`, ip, formHas("problem_solving", "notes"), { ...RUB, id: String(sc.id), notes: "second try", problem_solving: "1" }); const { data } = await admin.from("interview_scores").select("*").eq("request_id", sc.id); eq(data.length, 1); eq(data[0].notes, "Good job", "score overwritten after completion"); eq((await notes(s1.id, "Interview scored")).length, before); });
  await t("INT-28", async () => {
    await form(`/interviews/${sc.id}`, s1, formHas("rating"), { rating: "4" }); const { data } = await admin.from("interview_scores").select("student_rating").eq("request_id", sc.id).single(); eq(data.student_rating, 4);
    const n = await notes(ip.id, "You were rated"); ok(n.length >= 1 && /rated your interview 4\/5/.test(n.at(-1).body), "interviewer notification"); ok((await txt(`/interviews/${sc.id}`, s1)).includes("rated the interviewer 4/5"));
  });
  await t("INT-30", async () => ok(!(await get(`/interviews/${sc.id}`, s1)).text.includes('name="rating"'), "rate form still shown"));
  await t("INT-29", async () => {
    const open = await create(s1, { type: "dsa", topics: "rate-early", slots: "" }); const done = await sched(s1, ip); await score(done.id, ip, {});
    const forms = await get(`/interviews/${done.id}`, s1); // rate form present for completed, unrated
    for (const v of ["0", "6"]) { await form(`/interviews/${done.id}`, s1, formHas("rating"), { rating: v }); eq((await admin.from("interview_scores").select("student_rating").eq("request_id", done.id).single()).data.student_rating, null, `rating ${v}`); }
    await form(`/interviews/${done.id}`, s1, formHas("rating"), { rating: "5", id: String(done.id) }, s2); eq((await admin.from("interview_scores").select("student_rating").eq("request_id", done.id).single()).data.student_rating, null, "other student rated");
    await form(`/interviews/${done.id}`, s1, formHas("rating"), { rating: "5", id: String(open.id) }); const s = (await admin.from("interview_scores").select("*").eq("request_id", open.id)).data; eq(s.length, 0, "rated before completion");
  });
  await t("INT-31", async () => { const r = await create(s1, { type: "dsa", topics: "cancel me", slots: "" }); await form(`/interviews/${r.id}`, s1, (h) => h.includes("Cancel request")); eq((await row(r.id)).status, "cancelled"); });
  await t("INT-32", async () => { const r = await sched(s1, ip); await form(`/interviews/${r.id}`, s1, (h) => h.includes("Cancel request")); eq((await row(r.id)).status, "cancelled"); ok((await notes(ip.id, "Interview cancelled")).length >= 1); });
  await t("INT-33", async () => { const r = await sched(s1, ip); await score(r.id, ip, {}); const open = await create(s1, { type: "dsa", topics: "x", slots: "" }); await form(`/interviews/${open.id}`, s1, (h) => h.includes("Cancel request"), { id: String(r.id) }); eq((await row(r.id)).status, "completed"); });
  await t("INT-34", async () => { for (const p of ["abc", "99999999"]) { const r = await get(`/interviews/${p}`, s1); ok(r.status === 404 || /NEXT_HTTP_ERROR_FALLBACK;404/.test(r.text), `${p}: ${r.status}`); } });
  await t("INT-35", async () => { const r = await get(`/interviews/${r1.id}`, s2); ok(/NEXT_HTTP_ERROR_FALLBACK;404/.test(r.text) || r.status === 404, "other student's request visible"); ok(!r.text.includes("ZZ College")); });
  await t("INT-36", async () => {
    await form("/interviews", s2, (h) => h.includes("Become an interviewer") || !h.includes('name="type"') && !h.includes('name="id"')); eq((await admin.from("profiles").select("interviewer_status").eq("id", s2.id).single()).data.interviewer_status, "pending");
    ok((await txt("/interviews", s2)).includes("Your application is with an admin"));
    await admin.from("profiles").update({ interviewer_status: "revoked" }).eq("id", s2.id);
    const rev = await get("/interviews", s2); ok(rev.text.includes("access was revoked"), "revoked message");
    await form("/interviews", ip, (h) => !h.includes('name="type"') && !h.includes('name="id"'), {}, s2).catch(() => null); eq((await admin.from("profiles").select("interviewer_status").eq("id", s2.id).single()).data.interviewer_status, "revoked", "revoked user re-applied");
    await admin.from("profiles").update({ interviewer_status: "none" }).eq("id", s2.id);
  });
}
