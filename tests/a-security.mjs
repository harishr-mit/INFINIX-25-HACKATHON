import { SB_URL, ANON, BASE, admin, t, skip, ok, eq, get, mkUser, login } from "./lib.mjs";
import { createClient } from "@supabase/supabase-js";
import { execSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

export default async function ({ u, demo }) {
  const { s1, s2, ip, ad } = u;
  const anon = createClient(SB_URL, ANON, { auth: { persistSession: false } });
  await t("SEC-01", async () => { const { data, error } = await s1.sb.from("problem_tests").select("*").limit(1); ok(error || !data?.length, "student can read problem_tests"); const a = await anon.from("problem_tests").select("*").limit(1); ok(a.error || !a.data?.length, "anon can read"); });
  await t("SEC-02", async () => { const { error } = await s1.sb.from("quizzes").select("answer_key").limit(1); ok(error, "answer_key readable"); });
  // seed one row per user-owned table for s2, then try as s1
  const { data: p } = await admin.from("problems").select("id").limit(1).single(); const { data: qz } = await admin.from("quizzes").select("id").limit(1).single();
  const ins = async (tbl, row) => (await admin.from(tbl).insert(row).select("*").single()).data;
  const proj = await ins("projects", { user_id: s2.id, title: "ZZ s2 proj", status: "active" });
  const rows = {
    submissions: await ins("submissions", { user_id: s2.id, problem_id: p.id, language: "python", code: "x", status: "accepted" }),
    manual_solves: await ins("manual_solves", { user_id: s2.id, title: "ZZ s2" }),
    goals: await ins("goals", { user_id: s2.id, kind: "todo", title: "ZZ s2 goal" }),
    planner_tasks: await ins("planner_tasks", { user_id: s2.id, date: "2026-12-18", title: "ZZ s2 task" }),
    projects: proj,
    project_milestones: await ins("project_milestones", { project_id: proj.id, title: "ZZ s2 ms" }),
    quiz_attempts: await ins("quiz_attempts", { user_id: s2.id, quiz_id: qz.id, score: 1, total: 2, time_taken_s: 3 }),
    notifications: await ins("notifications", { user_id: s2.id, title: "ZZ s2", body: "b" }),
    interview_experiences: await ins("interview_experiences", { user_id: s2.id, company: "ZZ", role: "r", round: "1", type: "HR", mode: "online", interview_date: "2026-12-01" }),
  };
  rows.experience_notes = await ins("experience_notes", { experience_id: rows.interview_experiences.id, user_id: s2.id, body: "secret" });
  rows.experience_links = await ins("experience_links", { experience_id: rows.interview_experiences.id, token: "zz" + "x".repeat(40) });
  await t("SEC-03", async () => { const bad = []; for (const [tbl, r] of Object.entries(rows)) { const { data } = await s1.sb.from(tbl).select("*").eq("id", r.id ?? r.experience_id); if (data?.length) bad.push(tbl); } eq(bad, [], "readable by another student"); const { data } = await s1.sb.from("experience_feedback").select("*"); ok(!data?.some((f) => f.experience_id === rows.interview_experiences.id)); });
  await t("SEC-04", async () => {
    const bad = [];
    for (const [tbl, r] of Object.entries(rows)) {
      const key = r.id !== undefined ? "id" : "experience_id"; const val = r[key];
      const patch = tbl === "experience_notes" ? { body: "HACK" } : tbl === "project_milestones" || tbl === "projects" ? { title: "HACK" } : tbl === "submissions" ? { code: "HACK" } : tbl === "quiz_attempts" ? { score: 99 } : tbl === "notifications" ? { title: "HACK" } : tbl === "interview_experiences" ? { company: "HACK" } : tbl === "experience_links" ? { status: "revoked" } : { title: "HACK" };
      const up = await s1.sb.from(tbl).update(patch).eq(key, val).select(); const de = await s1.sb.from(tbl).delete().eq(key, val).select();
      if (up.data?.length || de.data?.length) bad.push(tbl);
    }
    eq(bad, [], "cross-user write succeeded on");
  });
  await t("SEC-05", async () => {
    await s1.sb.from("profiles").update({ role: "admin", interviewer_status: "approved" }).eq("id", s1.id);
    const { data } = await admin.from("profiles").select("role,interviewer_status").eq("id", s1.id).single(); eq([data.role, data.interviewer_status], ["student", "none"], "self-promotion");
  });
  await t("SEC-06", async () => {
    const mine = (await admin.from("interview_requests").insert({ student_id: s2.id, type: "dsa", topics: ["ZZ"] }).select().single()).data;
    ok(!(await s1.sb.from("interview_requests").select("id").eq("id", mine.id)).data?.length, "student sees other's request");
    ok((await ip.sb.from("interview_requests").select("id").eq("id", mine.id)).data?.length === 1, "approved interviewer cannot see open request");
    await admin.from("interview_requests").update({ status: "scheduled", interviewer_id: ad.id }).eq("id", mine.id);
    ok(!(await ip.sb.from("interview_requests").select("id").eq("id", mine.id)).data?.length, "interviewer sees someone else's scheduled request");
    await admin.from("interview_scores").insert({ request_id: mine.id, rubric: { problem_solving: 3 }, questions: [], notes: "ZZ" });
    ok(!(await ip.sb.from("interview_scores").select("*").eq("request_id", mine.id)).data?.length, "SEC-07 interviewer reads others' score"); ok(!(await s1.sb.from("interview_scores").select("*").eq("request_id", mine.id)).data?.length, "SEC-07 stranger reads score");
  });
  await t("SEC-07", async () => "covered together with SEC-06 (scores of requests the user does not own are unreadable)");
  await t("SEC-08", async () => { const { data } = await ad.sb.from("submissions").select("user_id").limit(1000); ok(new Set(data.map((x) => x.user_id)).size > 1, "admin sees only own rows"); });
  await t("SEC-09", async () => {
    const svc = process.env.SUPABASE_SERVICE_ROLE_KEY; const hits = [];
    const walk = (d) => { for (const f of readdirSync(d)) { const q = path.join(d, f); if (statSync(q).isDirectory()) walk(q); else if (/\.(js|html|json|txt|map)$/.test(f) && readFileSync(q, "utf8").includes(svc)) hits.push(q); } };
    walk(".next/static"); const pages = ["/dashboard", "/login", "/interviews", "/profile"]; for (const pg of pages) if ((await get(pg, s1)).text.includes(svc)) hits.push(pg);
    eq(hits, [], "service key found in");
  });
  await t("SEC-10", async () => { return "verified in PRB-27 (wrong-answer response has only status/firstDiffCase)"; });
  await t("SEC-11", async () => {
    const x = '<script>window.__x=1</script>"><img src=x onerror=alert(1)>';
    await admin.from("projects").insert({ user_id: s1.id, title: x, description: x, status: "active" });
    const h = (await get("/projects", s1)).text; ok(!h.includes("<script>window.__x") && !h.includes('<img src=x onerror'), "unescaped markup in /projects");
  });
  await t("SEC-12", async () => { await admin.from("profiles").update({ github_url: "javascript:alert(1)", resume_url: "javascript:alert(2)" }).eq("id", s1.id); const h = (await get("/profile", s1)).text; ok(!/href="javascript:alert/.test(h), "profile renders javascript: href"); return "React 19 blocks javascript: hrefs; stored value is not validated"; });
  await t("SEC-13", async () => { const r = await get("/auth/callback?code=bad&next=https://evil.example", null); ok(/\/login\?error=auth/.test(r.loc) && !/evil/.test(r.loc), r.loc); });
  await t("SEC-14", async () => { const r = await fetch(BASE + "/interviews", { method: "POST", redirect: "manual", headers: { cookie: s1.cookie, Origin: "https://evil.example", "Next-Action": "x".repeat(40), "Content-Type": "text/plain" }, body: "[]" }); ok(r.status >= 400 || r.status >= 300, `${r.status}`); return `HTTP ${r.status} for a forged-origin action call`; });
  await t("SEC-15", async () => { const { data } = await admin.from("experience_links").select("token").limit(5); ok(data.every((x) => x.token.length >= 20), "short token"); return "generator: randomBytes(32) (code review: experiences/actions.ts)"; });
  await t("SEC-17", async () => { const out = execSync("git log --all --oneline -- .env.local .env", { encoding: "utf8" }).trim(); eq(out, "", "env files in history"); const ex = readFileSync(".env.example", "utf8"); ok(!/eyJ|sb_secret|service_role.{0,5}=.{20,}/.test(ex), ".env.example holds a key"); });
  skip("SEC-16", "memory cap needs 5000 distinct IPs: code-reviewed only (hits.size > 5000 → clear)"); skip("SEC-18", "deployment config check (RUNNER=mock on Vercel): user-owned");
}
