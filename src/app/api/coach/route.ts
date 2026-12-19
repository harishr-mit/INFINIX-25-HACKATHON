import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUnified } from "@/lib/analytics/unified";
import { chat, generatePlan, setCachedPlan } from "@/lib/ai/coach";

// shortcut: in-memory per-instance limiter (10/min/user); use a shared store if deployed multi-instance.
const hits = new Map<string, number[]>();
const limited = (id: string) => {
  const now = Date.now(), h = (hits.get(id) ?? []).filter((t) => now - t < 60_000);
  h.push(now); hits.set(id, h);
  return h.length > 10;
};

export async function POST(req: Request) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (limited(user.id)) return NextResponse.json({ error: "Slow down: max 10 requests a minute." }, { status: 429 });
  const body = await req.json().catch(() => ({}));
  const [u, { data: me }] = await Promise.all([getUnified(), sb.from("profiles").select("target_companies").eq("id", user.id).single()]);
  const targets = (me?.target_companies as string[] | null) ?? [];
  if (body.plan) { const plan = await generatePlan(u, targets); setCachedPlan(user.id, plan); return NextResponse.json({ plan }); }
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return NextResponse.json({ error: "Empty message" }, { status: 400 });
  return NextResponse.json(await chat(u, targets, message));
}
