import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Lives under /login because proxy.ts leaves /login open to signed-out visitors.
// Signs in the seeded demo account server-side (session cookies set by the server client), then goes to the dashboard.
export async function GET(req: NextRequest) {
  const weak = req.nextUrl.searchParams.get("as") === "weak";
  const email = weak ? "vikram@placeprep.demo" : process.env.DEMO_EMAIL || "aarav@placeprep.demo";
  const password = process.env.DEMO_PASSWORD || "demo-pass-123";
  const { error } = await (await createClient()).auth.signInWithPassword({ email, password });
  const to = error ? "/login?demo=failed" : "/dashboard";
  return NextResponse.redirect(new URL(to, req.url), 303);
}
