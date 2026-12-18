// Shared helpers for tests/run.mjs. Everything that WRITES data runs as throwaway users (zz-test-*@placeprep.test), never the demo accounts.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const _fetch = globalThis.fetch;
globalThis.fetch = (u, o = {}) => _fetch(u, { signal: AbortSignal.timeout(90000), ...o });
export const BASE = (process.env.BASE_URL || "http://localhost:3100").replace(/\/$/, "");
export const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL, ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, SVC = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const PASS = "zz-test-pass-123";
export const admin = createClient(SB_URL, SVC, { auth: { persistSession: false, autoRefreshToken: false } });
export const results = {};
const rec = (id, r, note = "") => { results[id] = { r, note }; console.log(`${r === "P" ? "PASS" : r === "F" ? "FAIL" : "SKIP"}  ${id}${note ? "  " + note : ""}`); };
export async function t(id, fn) {
  try { const v = await fn(); if (v === false) rec(id, "F", "returned false"); else if (typeof v === "string" && v.startsWith("SKIP:")) rec(id, "-", v.slice(5).trim()); else rec(id, "P", typeof v === "string" ? v : ""); }
  catch (e) { rec(id, "F", String(e.message ?? e).replace(/\s+/g, " ").slice(0, 400)); }
}
export const skip = (id, why) => rec(id, "-", why);
export const ok = (c, msg = "assertion failed") => { if (!c) throw new Error(msg); };
export const eq = (a, b, msg = "") => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg} got ${JSON.stringify(a)} want ${JSON.stringify(b)}`); };
export const bad = (s) => /Internal Server Error|Application error|Unhandled Runtime Error/i.test(s);

// ---- users
export const created = [];
export async function mkUser(key, patch = {}) {
  const email = `zz-test-${key}@placeprep.test`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASS, email_confirm: true, user_metadata: { full_name: `ZZ ${key}` } });
  if (error) throw new Error(`createUser ${key}: ${error.message}`);
  created.push(data.user.id);
  for (let i = 0; i < 10; i++) { // profile row comes from a trigger
    const { data: p } = await admin.from("profiles").select("id").eq("id", data.user.id).maybeSingle();
    if (p) break; await new Promise((r) => setTimeout(r, 200));
  }
  if (Object.keys(patch).length) { const { error: e2 } = await admin.from("profiles").update(patch).eq("id", data.user.id); if (e2) throw new Error(`profile patch ${key}: ${e2.message}`); }
  return { id: data.user.id, email };
}
export async function login(email, pass = PASS) {
  const sb = createClient(SB_URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
  if (error) throw new Error(`${email}: ${error.message}`);
  const ref = new URL(SB_URL).hostname.split(".")[0];
  return { sb, id: data.user.id, email, cookie: `sb-${ref}-auth-token=base64-${Buffer.from(JSON.stringify(data.session)).toString("base64url")}` };
}
export async function cleanup() {
  const ids = created.length ? created : ["00000000-0000-0000-0000-000000000000"];
  for (const id of created) await admin.auth.admin.deleteUser(id);
  const left = {};
  for (const [tbl, col] of [["profiles", "id"], ["interview_requests", "student_id"], ["interview_requests", "interviewer_id"], ["notifications", "user_id"], ["submissions", "user_id"], ["manual_solves", "user_id"], ["goals", "user_id"], ["planner_tasks", "user_id"], ["projects", "user_id"], ["quiz_attempts", "user_id"], ["interview_experiences", "user_id"]]) {
    const { count, error } = await admin.from(tbl).select("*", { count: "exact", head: true }).in(col, ids);
    if (!error && count) { left[`${tbl}.${col}`] = count; await admin.from(tbl).delete().in(col, ids); } // orphan rows would show up in the demo: remove them
  }
  return left;
}

// ---- http
export const get = async (path, u, init = {}) => {
  const r = await fetch(BASE + path, { redirect: "manual", ...init, headers: { ...(u ? { cookie: u.cookie } : {}), ...(init.headers ?? {}) } });
  return { status: r.status, text: r.status < 300 || r.status >= 400 ? (await r.text()).replace(/<!-- -->/g, "") : "", loc: r.headers.get("location"), headers: r.headers };
};
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const attr = (tag, n) => { const m = tag.match(new RegExp(`\\s${n}="([^"]*)"`)); return m ? unesc(m[1]) : null; };

/** Submits a server-action <form> found on `path` the way a no-JS browser would. `pick(formHtml)` chooses the form; `over` overrides/adds fields. */
export async function form(path, u, pick, over = {}, postAs = u) {
  const page = await fetch(BASE + path, { headers: { cookie: u.cookie }, redirect: "manual" });
  const html = await page.text();
  const forms = [...html.matchAll(/<form[\s\S]*?<\/form>/g)].map((m) => m[0]).filter((f) => /\$ACTION_/.test(f));
  const f = forms.find(pick);
  if (!f) throw new Error(`no form matched on ${path} (page ${page.status}, ${forms.length} action forms)`);
  const fd = new FormData();
  for (const tag of f.match(/<input[^>]*>/g) ?? []) { const n = attr(tag, "name"), ty = attr(tag, "type") ?? "text"; if (n && !["checkbox", "radio", "submit", "button", "file", "image"].includes(ty)) fd.append(n, attr(tag, "value") ?? ""); }
  for (const m of f.matchAll(/<textarea[^>]*name="([^"]+)"[^>]*>([\s\S]*?)<\/textarea>/g)) fd.append(m[1], unesc(m[2]));
  for (const m of f.matchAll(/<select[^>]*name="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)) { const opts = [...m[2].matchAll(/<option([^>]*)>/g)].map((o) => o[1]); const o = opts.find((x) => /selected/.test(x)) ?? opts.find((x) => !/disabled/.test(x)); if (o) fd.append(m[1], attr(o, "value") ?? ""); }
  for (const [k, v] of Object.entries(over)) { fd.delete(k); if (v !== undefined && v !== null) for (const x of [].concat(v)) fd.append(k, x); }
  const r = await fetch(BASE + path, { method: "POST", body: fd, headers: { cookie: postAs.cookie }, redirect: "manual" });
  return { status: r.status, loc: r.headers.get("location"), text: await r.text() };
}
export const formHas = (...names) => (h) => names.every((n) => h.includes(`name="${n}"`));

// ---- server actions called with arguments (not forms): look the id up in the build manifest by exported name
const man = JSON.parse(readFileSync(".next/server/server-reference-manifest.json", "utf8")).node;
export function actionId(name, fileHint = "") { const e = Object.entries(man).find(([, v]) => v.exportedName === name && v.filename.includes(fileHint)); if (!e) throw new Error(`action ${name} not in manifest`); return e[0]; }
export async function act(name, u, args, page, fileHint = "") {
  const r = await fetch(BASE + page, { method: "POST", redirect: "manual", headers: { cookie: u.cookie, "Next-Action": actionId(name, fileHint), "Content-Type": "text/plain;charset=UTF-8", Accept: "text/x-component" }, body: JSON.stringify(args) });
  return { status: r.status, text: await r.text() };
}

/** Deletes every zz-test-* user (also leftovers of a killed run) and their rows. */
export async function sweep() {
  const ids = [];
  for (let page = 1; ; page++) { const { data } = await admin.auth.admin.listUsers({ page, perPage: 200 }); const us = data?.users ?? []; ids.push(...us.filter((x) => x.email?.startsWith("zz-test-")).map((x) => x.id)); if (us.length < 200) break; }
  created.push(...ids.filter((i) => !created.includes(i)));
  return created.length;
}
