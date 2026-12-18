import { BASE, SB_URL, ANON, PASS, admin, created, t, skip, ok, eq, bad, get, login } from "./lib.mjs";
import { createClient } from "@supabase/supabase-js";

export default async function ({ u, demo }) {
  const guarded = ["/dashboard", "/dsa", "/problems", "/log", "/aptitude", "/interviews", "/projects", "/goals", "/profile", "/settings", "/notifications", "/admin"];
  await t("AUTH-01", async () => { const r = await get("/dashboard"); ok(r.status >= 300 && r.status < 400 && /\/login/.test(r.loc), `${r.status} ${r.loc}`); });
  await t("AUTH-02", async () => { for (const p of guarded) { const r = await get(p); ok(r.status >= 300 && r.status < 400 && /\/login/.test(r.loc ?? ""), `${p} -> ${r.status} ${r.loc}`); } });
  await t("AUTH-03", async () => {
    eq((await get("/login")).status, 200);
    const f = await get("/feedback/" + "a".repeat(30)); ok(!/\/login/.test(f.loc ?? ""), "feedback redirected to login");
    const a = await get("/api/feedback/" + "a".repeat(30), null, { method: "POST", body: "{}", headers: { "content-type": "application/json" } }); ok(!/\/login/.test(a.loc ?? ""), "api/feedback redirected to login");
  });
  await t("AUTH-04", async () => { const r = await get("/api/run", null, { method: "POST", body: JSON.stringify({ slug: "array-sum", language: "python", code: "print(1)", mode: "run" }), headers: { "content-type": "application/json" } }); ok(r.status >= 300 && r.status < 400 && /login/.test(r.loc), `${r.status}`); });
  await t("AUTH-05", async () => { const r = await get("/", u.s1); ok((r.status >= 300 && /\/dashboard/.test(r.loc)) || (r.status === 200 && /NEXT_REDIRECT;replace;\/dashboard/.test(r.text)), `${r.status} ${r.loc}`); return r.status === 200 ? "streamed redirect (HTTP 200 + client redirect to /dashboard)" : ""; });

  const anon = () => createClient(SB_URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  const email = "zz-test-signup@placeprep.test";
  await t("AUTH-06", async () => {
    const { data, error } = await anon().auth.signUp({ email, password: PASS, options: { data: { full_name: "ZZ Signup" } } });
    if (error) throw new Error(error.message); created.push(data.user.id);
    await new Promise((r) => setTimeout(r, 600));
    const { data: p } = await admin.from("profiles").select("full_name, role").eq("id", data.user.id).single();
    eq(p.full_name, "ZZ Signup"); eq(p.role, "student"); ok(!!data.session, "no session after signUp (email confirmation on?)");
  });
  await t("AUTH-07", async () => { const { data, error } = await anon().auth.signUp({ email, password: PASS }); ok(error || !data.session, "duplicate signup silently produced a session"); return error ? `error: ${error.message}` : "no error but no session (obfuscated duplicate)"; });
  await t("AUTH-08", async () => { const { error } = await anon().auth.signUp({ email: "zz-test-short@placeprep.test", password: "123" }); ok(!!error, "short password accepted"); });
  await t("AUTH-09", async () => { const { error } = await anon().auth.signInWithPassword({ email, password: PASS }); ok(!error, error?.message); });
  await t("AUTH-10", async () => { const { error } = await anon().auth.signInWithPassword({ email, password: "wrong-pass" }); ok(!!error); });
  await t("AUTH-11", async () => { const { error } = await anon().auth.signInWithPassword({ email: "nobody-zz@placeprep.test", password: PASS }); ok(!!error); });
  skip("AUTH-12", "client-side toggle: browser check");
  await t("AUTH-13", async () => { const r = await fetch(`${SB_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(BASE + "/auth/callback")}`, { redirect: "manual", headers: { apikey: ANON } }); return `Supabase answers HTTP ${r.status} (${r.status === 302 ? "provider ENABLED" : "provider disabled: user sees a JSON error page"})`; });
  skip("AUTH-14", "needs a real Google account sign-in (user-owned)");
  await t("AUTH-15", async () => { for (const q of ["", "?code=bad"]) { const r = await get("/auth/callback" + q); ok(r.status >= 300 && /\/login\?error=auth/.test(r.loc), `${q} -> ${r.status} ${r.loc}`); } });
  await t("AUTH-16", async () => { const r = await get("/login", u.s1); eq(r.status, 200); ok(!bad(r.text)); });
  skip("AUTH-17", "browser check (sign-out click, back button)");
  skip("AUTH-18", "needs waiting out the token lifetime (1 h): not run");
  await t("AUTH-19", async () => {
    const r = await get("/dashboard", u.s1); eq(r.status, 200);
    for (const l of ["Dashboard", "Code", "Aptitude", "Mock interviews", "Projects", "Goals &amp; planner", "Notifications", "Profile", "Settings"]) ok(r.text.includes(l), `missing ${l}`);
    ok(!/href="\/admin"/.test(r.text), "student sees Admin link");
  });
  await t("AUTH-20", async () => { const r = await get("/admin", u.ad); eq(r.status, 200); ok(/href="\/admin"/.test(r.text) && r.text.includes("Manage"), "admin link missing"); });
  await t("AUTH-21", async () => { const r = await get("/log", u.s1); ok(/href="\/dsa"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/dsa"/.test(r.text), "Code not highlighted on /log"); const p = await get("/problems/array-sum", u.s1); ok(/href="\/dsa"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/dsa"/.test(p.text), "Code not highlighted on /problems/*"); });
  await t("AUTH-22", async () => {
    await admin.from("notifications").insert([{ user_id: u.s2.id, title: "t1", body: "b" }, { user_id: u.s2.id, title: "t2", body: "b" }]);
    ok(/aria-label="2 unread"/.test((await get("/dashboard", u.s2)).text), "badge 2 missing");
    await admin.from("notifications").update({ read: true }).eq("user_id", u.s2.id);
    ok(!/unread"/.test((await get("/dashboard", u.s2)).text), "badge not cleared");
  });
  skip("AUTH-23", "mobile viewport: browser check");
  await t("AUTH-24", async () => { const r = await get("/does-not-exist", u.s1); eq(r.status, 404); });
  skip("AUTH-25", "needs a forced server error: not run");
}
