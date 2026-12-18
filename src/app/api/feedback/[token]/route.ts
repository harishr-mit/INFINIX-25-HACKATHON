import { NextResponse } from "next/server";
import { createAdmin } from "@/lib/supabase/server";
import { parseFeedback } from "@/lib/experiences";

// Public endpoint (no login): the unguessable token IS the credential. Uses the service role, scoped to that one link.
// shortcut: in-memory rate limit, resets per server instance; move to Redis/Upstash if deployed on many serverless instances.
const hits = new Map<string, number[]>();
function limited(key: string) {
  const now = Date.now(), recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  recent.push(now); hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 8; // more than 8 requests per minute per IP+token
}

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (limited(`${ip}:${token.slice(0, 12)}`)) return NextResponse.json({ error: "Too many attempts. Please wait a minute." }, { status: 429 });
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return NextResponse.json({ error: "This feedback link is not valid." }, { status: 404 });

  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const v = parseFeedback(body);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });

  const admin = createAdmin();
  // atomically claim the link: only an 'active' link can flip to 'used', so two submissions can never both succeed
  const { data: link } = await admin.from("experience_links").update({ status: "used", used_at: new Date().toISOString() })
    .eq("token", token).eq("status", "active").select("id, experience_id").maybeSingle();
  if (!link) {
    const { data: old } = await admin.from("experience_links").select("status").eq("token", token).maybeSingle();
    const msg = !old ? "This feedback link is not valid." : old.status === "used" ? "Feedback was already submitted with this link. Thank you!" : "This feedback link has been disabled by the candidate.";
    return NextResponse.json({ error: msg }, { status: old ? 409 : 404 });
  }
  const { error } = await admin.from("experience_feedback").insert({ link_id: link.id, experience_id: link.experience_id, ratings: v.ratings, ...v.text });
  if (error) {
    await admin.from("experience_links").update({ status: "active", used_at: null }).eq("id", link.id); // let them retry
    return NextResponse.json({ error: "Could not save your feedback. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
