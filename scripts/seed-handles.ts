// node --env-file=.env.local scripts/seed-handles.ts   (idempotent) — sets LeetCode/Codeforces/GitHub handles on the demo students' auth user_metadata.
import { createClient } from "@supabase/supabase-js";
import { DEMO } from "./demo-handles.ts";

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const { data, error } = await sb.auth.admin.listUsers({ perPage: 1000 });
if (error) throw error;
for (const [name, h] of Object.entries(DEMO)) {
  const u = data.users.find((x) => x.email === `${name}@placeprep.demo`);
  if (!u) { console.log(`skip ${name}: user not found`); continue; }
  const r = await sb.auth.admin.updateUserById(u.id, { user_metadata: { ...u.user_metadata, ...h } });
  console.log(name, r.error ? `ERROR ${r.error.message}` : "ok", JSON.stringify(h));
}
