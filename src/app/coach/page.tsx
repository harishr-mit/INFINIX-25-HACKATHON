import { Bot } from "lucide-react";
import { getUnified } from "@/lib/analytics/unified";
import { createClient } from "@/lib/supabase/server";
import { fallbackPlan, getCachedPlan } from "@/lib/ai/coach";
import { PageShell, Ring } from "@/components/kit";
import { CoachBoard } from "@/components/coach/board";

export default async function Coach() {
  const u = await getUnified();
  const { data: { user } } = await (await createClient()).auth.getUser();
  const cached = user ? getCachedPlan(user.id) : null;
  const plan = cached ?? fallbackPlan(u);
  const fix = [...u.breakdown].sort((a, b) => a.score - b.score).slice(0, 3).map((b) => ({ label: b.label, score: Math.round(b.score), why: b.detail }));
  return (
    <PageShell title={<span className="flex items-center gap-2"><Bot className="size-7 text-primary" />AI Coach</span>} subtitle="A plan built from your LeetCode, Codeforces, GitHub and practice data.">
      <CoachBoard initialPlan={plan} auto={!cached} fix={fix} readiness={<Ring value={u.readiness} size={88} stroke={8} />} />
    </PageShell>
  );
}
