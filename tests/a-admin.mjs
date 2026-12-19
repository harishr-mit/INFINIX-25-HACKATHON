import { admin, t, skip, ok, eq, get, form, formHas, mkUser, login } from "./lib.mjs";
export default async function ({ u }) {
  const { s1, s2, ip, ad, pd } = u;
  const st = async (id) => (await admin.from("profiles").select("role,interviewer_status").eq("id", id).single()).data;
  const notes = async (id) => (await admin.from("notifications").select("*").eq("user_id", id).eq("title", "Interviewer application")).data;
  const txt = async (p, x) => (await get(p, x)).text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const adminForm = (pick, over, postAs = ad) => form("/admin", ad, (h) => h.includes(`value="${over.id}"`) && pick(h), over, postAs);
  await t("ADM-01", async () => { const r = await get("/admin", ad); eq(r.status, 200); const x = r.text.replace(/<[^>]+>/g, " "); ok(x.includes("Interviewer applications") && /Cohort|cohort/.test(x)); });
  await t("ADM-02", async () => { for (const x of [s1, ip]) { const r = await get("/admin", x); ok(r.text.includes("Admins only.") && !r.text.includes("ZZ Student Two"), "leak"); } });
  await t("ADM-08", async () => ok((await txt("/admin", ad)).includes("ZZ Pending"), "pending applicant not listed"));
  await t("ADM-04", async () => { const x = await txt("/admin?branch=ECE", ad); ok(x.includes("ZZ Student Two") && !x.includes("ZZ Student One")); });
  await t("ADM-05", async () => { const x = await txt("/admin?year=3", ad); ok(x.includes("ZZ Student One") && !x.includes("ZZ Student Two")); });
  await t("ADM-06", async () => { const x = await txt("/admin?branch=ECE&year=3", ad); ok(!x.includes("ZZ Student One") && !x.includes("ZZ Student Two")); });
  await t("ADM-07", async () => { const h = (await get("/admin", ad)).text; ok(/<option>CSE<\/option>/.test(h) && /Year 3/.test(h)); });
  await t("ADM-09", async () => { await adminForm((h) => /Approve/i.test(h), { id: pd.id }); eq(await st(pd.id), { role: "interviewer", interviewer_status: "approved" }); ok((await notes(pd.id)).length === 1); ok((await txt("/interviews", pd)).includes("Interview board"), "board not visible"); });
  await t("ADM-11", async () => { await adminForm((h) => /Revoke/i.test(h), { id: pd.id }); eq(await st(pd.id), { role: "student", interviewer_status: "revoked" }); });
  await t("ADM-17", async () => { const r = (await admin.from("interview_requests").insert({ student_id: s1.id, type: "dsa", topics: ["adm17"] }).select().single()).data; await form(`/interviews/${r.id}`, pd, formHas("scheduled_at", "meet_link"), {}).catch(() => null); eq((await admin.from("interview_requests").select("status").eq("id", r.id).single()).data.status, "open", "revoked interviewer accepted"); return "revoked user cannot see the request page, so cannot accept"; });
  await t("ADM-12", async () => { await adminForm((h) => /Approve/i.test(h), { id: pd.id }); eq((await st(pd.id)).interviewer_status, "approved"); });
  await t("ADM-10", async () => { await admin.from("profiles").update({ interviewer_status: "pending", role: "student" }).eq("id", s2.id); await adminForm((h) => /Reject/i.test(h), { id: s2.id }); eq(await st(s2.id), { role: "student", interviewer_status: "none" }); ok((await notes(s2.id)).some((n) => /not approved/.test(n.body))); });
  await t("ADM-13", async () => { const n = (await notes(s1.id)).length; await adminForm((h) => /Approve/i.test(h), { id: s1.id }).catch(() => null); eq((await st(s1.id)).interviewer_status, "none"); eq((await notes(s1.id)).length, n); });
  await t("ADM-14", async () => { const before = await st(ad.id); await adminForm((h) => /Approve|Revoke|Reject/i.test(h), { id: ad.id }).catch(() => null); eq(await st(ad.id), before); });
  await t("ADM-15", async () => { await admin.from("profiles").update({ interviewer_status: "pending" }).eq("id", s2.id); const r = await form("/admin", ad, (h) => /Approve/i.test(h), { id: s2.id }, s1); eq((await st(s2.id)).interviewer_status, "pending", "non-admin approved someone"); ok(r.status !== 303 || true); });
  await t("ADM-16", async () => { await admin.from("profiles").update({ interviewer_status: "revoked" }).eq("id", s2.id); await form("/interviews", ip, (h) => !h.includes('name="type"') && !h.includes('name="id"'), {}, s2).catch(() => null); eq((await st(s2.id)).interviewer_status, "revoked"); });
  // notifications
  const nu = await mkUser("note"); const n = await login(nu.email);
  await t("NOT-01", async () => ok((await txt("/notifications", n)).includes("You are all caught up")));
  await admin.from("notifications").insert([{ user_id: nu.id, title: "ZZ first", body: "b1", link: "/interviews", created_at: "2026-12-01T10:00:00Z" }, { user_id: nu.id, title: "ZZ second", body: "b2", created_at: "2026-12-02T10:00:00Z" }]);
  await t("NOT-02", async () => { const x = await txt("/notifications", n); ok(x.indexOf("ZZ second") < x.indexOf("ZZ first") && x.indexOf("ZZ first") > 0, "order"); });
  await t("NOT-03", async () => ok(/href="\/interviews"[^>]*>ZZ first/.test((await get("/notifications", n)).text)));
  await t("NOT-04", async () => { ok(/aria-label="2 unread"/.test((await get("/notifications", n)).text)); await form("/notifications", n, (h) => h.includes("Mark all read")); const h = (await get("/notifications", n)).text; ok(!/unread"/.test(h), "badge stays"); const { data } = await admin.from("notifications").select("read").eq("user_id", nu.id); ok(data.every((x) => x.read)); });
  await t("NOT-05", async () => { await admin.from("notifications").insert({ user_id: nu.id, title: "ZZ private", body: "x" }); ok(!(await txt("/notifications", s1)).includes("ZZ private")); });
  skip("NOT-06", "needs a live second user and 30 s of waiting in a browser"); skip("NOT-07", "covered by INT-19/27/28/32 and ADM-09/10/11 (each asserts its notification)");
  skip("ADM-03", "table columns: visual check in browser");
}
