import { LineChart } from "lucide-react";
import { PageShell, GradientText } from "@/components/kit";
import { TabBar, TABS, type TabKey } from "@/components/analytics/parts";
import { createClient } from "@/lib/supabase/server";
import { getUnified } from "@/lib/analytics/unified";
import type { Ctx } from "./ctx";
import { Consistency, Overview, Topics } from "./tabs-core";
import { Codeforces, GitHub, LeetCode } from "./tabs-platform";
import { Practice } from "./tabs-practice";

export const metadata = { title: "Analytics" };

export default async function Analytics({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const active: TabKey = TABS.find(([k]) => k === tab)?.[0] ?? "overview";
  const sb = await createClient();
  const [u, { data: { user } }] = await Promise.all([getUnified(), sb.auth.getUser()]);
  const [{ data: projects }, { data: milestones }] = active === "github"
    ? await Promise.all([sb.from("projects").select("id, title, status, tech_stack, github_url, created_at").eq("user_id", user!.id).order("created_at", { ascending: false }), sb.from("project_milestones").select("project_id, done")])
    : [{ data: [] }, { data: [] }];
  const ctx: Ctx = { u, ds: u.builtin.ds, streak: u.builtin.streak, projects: projects ?? [], milestones: milestones ?? [] };
  const View = { overview: Overview, topics: Topics, leetcode: LeetCode, codeforces: Codeforces, github: GitHub, practice: Practice, consistency: Consistency }[active];
  return (
    <PageShell width="wide" title={<span className="flex items-center gap-2"><LineChart className="size-6 text-primary" /><GradientText>Analytics</GradientText></span>} subtitle="Every platform, every signal, in one place.">
      <TabBar active={active} />
      <View {...ctx} />
    </PageShell>
  );
}
