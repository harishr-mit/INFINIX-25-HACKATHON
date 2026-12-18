import { SB_URL, ANON, PASS, admin, created, t, skip, ok, eq, bad, get, form, formHas, login, mkUser } from "./lib.mjs";

export default async function ({ u }) {
  const s = u.s1;
  await t("PROF-01", async () => { const r = await get("/profile", s); eq(r.status, 200); for (const x of ["ZZ Student One", "CSE", "Year 3", "ZZ College", s.email]) ok(r.text.includes(x), `missing ${x}`); ok(/>student</.test(r.text), "role chip"); });
  const save = (over) => form("/profile", s, formHas("full_name", "target_roles"), over);
  const row = async () => (await admin.from("profiles").select("*").eq("id", s.id).single()).data;
  await t("PROF-02", async () => {
    await save({ full_name: "Zed One", college: "Col X", branch: "IT", year: "4", cgpa: "9.1", target_roles: "SDE, Data Analyst", target_companies: "Google, Zoho", resume_url: "https://r.example/cv", github_url: "https://github.com/zz", linkedin_url: "https://linkedin.com/in/zz" });
    const p = await row(); eq([p.full_name, p.college, p.branch, p.year, Number(p.cgpa), p.target_companies, p.resume_url, p.github_url, p.linkedin_url], ["Zed One", "Col X", "IT", 4, 9.1, ["Google", "Zoho"], "https://r.example/cv", "https://github.com/zz", "https://linkedin.com/in/zz"]);
  });
  await t("PROF-03", async () => eq((await row()).target_roles, ["SDE", "Data Analyst"]));
  await t("PROF-04", async () => { await save({ target_roles: " a ,, b ," }); eq((await row()).target_roles, ["a", "b"]); });
  await t("PROF-05", async () => { await save({ year: "", cgpa: "" }); const p = await row(); eq([p.year, p.cgpa], [null, null]); });
  await t("PROF-06", async () => { await save({ cgpa: "8.75" }); eq(Number((await row()).cgpa), 8.75); });
  await t("PROF-07", async () => { const h = (await get("/profile", s)).text; ok(/href="https:\/\/github.com\/zz"[^>]*target="_blank"/.test(h) || /target="_blank"[^>]*href="https:\/\/github.com\/zz"/.test(h), "GitHub link"); ok(h.includes("Resume") && h.includes("LinkedIn")); });
  await t("PROF-08", async () => {
    await save({ full_name: "Zed One", college: "C", branch: "B", year: "3", cgpa: "8", target_roles: "x", target_companies: "y", resume_url: "https://a.b", github_url: "https://a.b", linkedin_url: "https://a.b" });
    ok((await get("/profile", s)).text.includes("100%"), "100%");
    const e = u.s2; await form("/profile", e, formHas("full_name", "target_roles"), { full_name: "", college: "", branch: "", year: "", cgpa: "", target_roles: "", target_companies: "", resume_url: "", github_url: "", linkedin_url: "" });
    ok((await get("/profile", e)).text.includes("0%"), "0%");
  });
  await t("PROF-09", async () => {
    await save({ full_name: "Aarav Mehta" }); ok(/>AM</.test((await get("/profile", s)).text), "AM");
    await form("/profile", u.s2, formHas("full_name"), { full_name: "" }); ok(/>ZP</.test((await get("/profile", u.s2)).text), "email initials ZP");
  });
  await t("PROF-10", async () => { const h = (await get("/profile", s)).text; for (const n of ["resume_url", "github_url", "linkedin_url"]) ok(new RegExp(`<input[^>]*name="${n}"[^>]*type="url"|<input[^>]*type="url"[^>]*name="${n}"`).test(h), n); });
  await t("PROF-11", async () => { await u.s1.sb.from("profiles").update({ full_name: "HACKED" }).eq("id", u.s2.id); const { data } = await admin.from("profiles").select("full_name").eq("id", u.s2.id).single(); ok(data.full_name !== "HACKED", "cross-user update worked"); });

  // heatmap + skills
  const { data: pr } = await admin.from("problems").select("id, topic_id").limit(3);
  const hm = await mkUser("heat"); const h = await login(hm.email);
  await t("HEAT-02", async () => { const r = await get("/profile", h); ok(r.text.includes("0 practice actions in the last year") && !bad(r.text)); });
  await t("SKILL-02", async () => ok((await get("/profile", h)).text.includes("Solve problems or add a project to see skills here.")));
  await admin.from("submissions").insert([{ user_id: h.id, problem_id: pr[0].id, language: "python", code: "x", status: "accepted" }, { user_id: h.id, problem_id: pr[1].id, language: "python", code: "x", status: "wrong" }]);
  await admin.from("manual_solves").insert({ user_id: h.id, title: "ZZ solve", platform: "LC" });
  const { data: qz } = await admin.from("quizzes").select("id").limit(1).single();
  await admin.from("quiz_attempts").insert({ user_id: h.id, quiz_id: qz.id, score: 1, total: 2, time_taken_s: 10 });
  await t("HEAT-01", async () => { const r = await get("/profile", h); ok(/title="\d+ on [A-Z][a-z]{2} [A-Z][a-z]{2} \d+ \d{4}"/.test(r.text)); ok(/bg-green-/.test(r.text), "no shaded cell"); });
  await t("HEAT-03", async () => { const r = await get("/profile", h); ok(r.text.includes("4 practice actions in the last year"), (r.text.match(/\d+ practice actions/) ?? [])[0]); });
  await t("HEAT-04", async () => ok(/title="4 on /.test((await get("/profile", h)).text) || /title="[1-9] on /.test((await get("/profile", h)).text), "tooltip title with count"));
  await t("SKILL-01", async () => { const r = await get("/profile", h); ok(r.text.includes("Languages") && r.text.includes("Python") && r.text.includes("Beginner")); });
  await t("SKILL-03", async () => {
    await admin.from("projects").insert({ user_id: h.id, title: "ZZ proj", tech_stack: ["React"], status: "active" });
    const r = await get("/profile", h); ok(r.text.includes("Project technologies") && r.text.includes("React"));
  });

  // settings
  await t("SET-01", async () => { const r = await get("/settings", s); ok(r.text.includes("Change password") && r.text.includes("Sign out everywhere") || /Current password/.test(r.text), "forms missing"); });
  skip("SET-03", "client-side form (wrong current password message): browser check");
  skip("SET-04", "client-side form (mismatch message): browser check");
  await t("SET-02", async () => {
    const x = await mkUser("pw"); const xu = await login(x.email);
    const { error } = await xu.sb.auth.updateUser({ password: "zz-new-pass-456" }); ok(!error, error?.message);
    await login(x.email, "zz-new-pass-456"); let old = true; try { await login(x.email); } catch { old = false; } ok(!old, "old password still works");
    return "API-level only (the form's client-side wrapper is covered by SET-03/04 in browser)";
  });
  await t("SET-05", async () => {
    const x = await mkUser("so"); const a = await login(x.email), b = await login(x.email);
    ok((await get("/dashboard", b)).status === 200, "session b alive");
    await a.sb.auth.signOut({ scope: "global" });
    const r = await get("/dashboard", b); ok(r.status >= 300 && /login/.test(r.loc ?? ""), `second session still valid: ${r.status}`);
  });
}
