// BASE_URL=https://your-app.vercel.app node --env-file=.env.local scripts/smoke.mjs
// Signs in as demo accounts (password from scripts/seed-demo.ts) and checks every page, the judge API and the admin screens.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const PASS = "demo-pass-123";
let fails = 0;
const check = (name, ok, extra = "") => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  " + extra : ""}`); };

async function session(email) {
  const sb = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await sb.auth.signInWithPassword({ email, password: PASS });
  if (error) throw new Error(`${email}: ${error.message}`);
  const ref = new URL(url).hostname.split(".")[0];
  return { sb, cookie: `sb-${ref}-auth-token=base64-${Buffer.from(JSON.stringify(data.session)).toString("base64url")}` };
}
const get = async (path, cookie) => { const r = await fetch(BASE + path, { headers: cookie ? { cookie } : {}, redirect: "manual" }); return { status: r.status, text: r.status < 300 ? await r.text() : "", loc: r.headers.get("location") }; };
const bad = (t) => /Internal Server Error|Application error|Unhandled Runtime Error/i.test(t);

// signed out -> /login
const anon = await get("/dashboard");
check("signed-out /dashboard redirects to /login", anon.status >= 300 && anon.status < 400 && /\/login/.test(anon.loc ?? ""));
check("/login renders", (await get("/login")).status === 200);

const s = await session("aarav@placeprep.demo");
const { data: quiz } = await s.sb.from("quizzes").select("id").limit(1).single();
const { data: iv } = await s.sb.from("interview_requests").select("id").limit(1).single();
for (const p of ["/dashboard", "/dsa", "/dsa/arrays", "/problems/array-sum", "/log", "/aptitude", `/aptitude/${quiz.id}`, "/interviews", `/interviews/${iv.id}`, "/goals", "/projects", "/profile", "/notifications"]) {
  const r = await get(p, s.cookie);
  check(`student ${p}`, r.status === 200 && !bad(r.text), `HTTP ${r.status}`);
}
const nonAdmin = await get("/admin", s.cookie);
check("student sees 'Admins only' on /admin", nonAdmin.status === 200 && /Admins only/.test(nonAdmin.text));

// judge: a correct Python solution must be accepted on the whole hidden test set; a wrong one must not (local runner only)
const prob = JSON.parse(readFileSync("content/problems.json", "utf8")).problems.find((p) => p.slug === "array-sum");
const run = (code) => fetch(BASE + "/api/run", { method: "POST", headers: { "Content-Type": "application/json", cookie: s.cookie }, body: JSON.stringify({ slug: "array-sum", language: "python", code, mode: "submit" }) }).then((r) => r.json());
const good = await run(prob.starter_code.python.replace("    pass", "    return sum(a)"));
check("submit correct solution -> accepted", good.status === "accepted", good.mock ? "(mock runner)" : "(local runner)");
if (!good.mock) check("submit wrong solution -> wrong", (await run(prob.starter_code.python.replace("    pass", "    return sum(a) + 1"))).status === "wrong");

const a = await session("admin@placeprep.demo");
const admin = await get("/admin", a.cookie);
check("admin /admin cohort table", admin.status === 200 && /Interviewer applications/.test(admin.text) && !bad(admin.text));
const i = await session("priya@placeprep.demo");
check("interviewer /interviews board", (await get("/interviews", i.cookie)).text.includes("Open board"));

console.log(fails ? `\n${fails} FAILED` : "\nall smoke checks passed");
process.exit(fails ? 1 : 0);
