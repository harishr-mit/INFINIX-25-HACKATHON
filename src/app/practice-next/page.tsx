import Link from "next/link";
import { ListChecks, Sparkles, Target } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getUnified } from "@/lib/analytics/unified";
import { canonTopic } from "@/lib/analytics/topics";
import { COMPANIES, getCompany } from "@/lib/companies";
import { BANK } from "@/lib/problem-bank";
import { recommend, type RecBuiltin } from "@/lib/recommend";
import { BentoCard, BentoGrid, EmptyState, PageShell, SectionHeader } from "@/components/kit";
import { DiffPill, OpenLink, PatternChip, RecRow, StatusIcon } from "@/components/practice-next/parts";

export const metadata = { title: "What to solve next" };

export default async function PracticeNext({ searchParams }: { searchParams: Promise<{ company?: string }> }) {
  const { company: sel } = await searchParams;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [u, me, topics, problems, subs] = await Promise.all([
    getUnified(),
    sb.from("profiles").select("target_companies").eq("id", user!.id).single(),
    sb.from("topics").select("id, slug, name, area"),
    sb.from("problems").select("id, slug, title, difficulty, topic_id"),
    sb.from("submissions").select("problem_id").eq("user_id", user!.id).eq("status", "accepted"),
  ]);
  // company: ?company=slug, "general" = none, else the first profile target we have a profile for
  const targets = ((me.data?.target_companies as string[] | null) ?? []).map((t) => t.toLowerCase());
  const target = COMPANIES.find((c) => targets.some((t) => t.includes(c.name.toLowerCase().split(" ")[0]) || c.name.toLowerCase().includes(t)));
  const company = sel === "general" ? undefined : getCompany(sel) ?? target;

  const topicSlug = new Map((topics.data ?? []).filter((t) => t.area === "dsa").map((t) => [t.id as number, canonTopic(t.slug) ?? canonTopic(t.name)]));
  const accepted = new Set((subs.data ?? []).map((s) => s.problem_id as number));
  const builtin: RecBuiltin[] = (problems.data ?? []).flatMap((p) => { const topic = topicSlug.get(p.topic_id as number); return topic ? [{ slug: p.slug, title: p.title, difficulty: p.difficulty, topic, done: accepted.has(p.id) }] : []; });
  const recs = recommend({
    topics: u.topics.map((t) => ({ slug: t.slug, name: t.name, score: t.score })),
    solved: u.platforms.leetcode?.data.recentAc ?? [], builtin, bank: BANK, company: company ? { name: company.name, focus: company.focus } : null,
  });
  const chip = (active: boolean) => `rounded-full border px-3 py-1 text-xs transition ${active ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground hover:text-foreground"}`;

  return (
    <PageShell title="What to solve next" subtitle={company ? `Ranked by your weakest topics that ${company.name} cares about. Company focus is approximate.` : "Ranked by your weakest core interview topics."}>
      <div className="flex flex-wrap gap-2">
        <Link href="/practice-next?company=general" className={chip(!company)}>General</Link>
        {COMPANIES.map((c) => <Link key={c.slug} href={`/practice-next?company=${c.slug}`} className={chip(company?.slug === c.slug)}>{c.name}</Link>)}
      </div>
      {recs.next.length === 0 ? <EmptyState icon={ListChecks} title="Nothing left to recommend" hint="You have cleared every problem in the focus topics. Try another company." /> : (
        <BentoGrid>
          <div className="space-y-3 sm:col-span-6 lg:col-span-8">
            <SectionHeader icon={Target} title="Your next 10" description="Easy while a topic is under 30/100, medium up to 70, then hard." />
            <ol className="space-y-2">{recs.next.map((r, i) => <RecRow key={r.key} r={r} n={i + 1} />)}</ol>
          </div>
          <BentoCard span={4} title="Daily 3" icon={Sparkles}>
            <p className="mb-2 text-xs text-muted-foreground">Three different topics, about {recs.daily.reduce((s, r) => s + r.minutes, 0)} minutes.</p>
            <ul className="space-y-3">{recs.daily.map((r) => (
              <li key={r.key} className="space-y-1"><div className="flex flex-wrap items-center gap-2 text-sm font-medium">{r.title}<DiffPill d={r.difficulty} /></div><div className="flex items-center justify-between text-xs text-muted-foreground"><span>{r.topicName}</span><OpenLink r={r} /></div></li>
            ))}</ul>
          </BentoCard>
        </BentoGrid>
      )}
      <section className="space-y-3">
        <SectionHeader title="Topic ladders" description="Done, next and later per topic. Only your 20 most recent LeetCode accepts and built-in solves are detected as done." />
        <div className="space-y-2">
          {[...recs.ladders].sort((a, b) => a.score - b.score).map((l) => (
            <details key={l.topic} className="glass group p-3.5" open={recs.next.some((r) => r.topic === l.topic) && l.score < 30}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                <span className="font-medium">{l.name}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{Math.round(l.score)}/100 · {l.items.filter((i) => i.status === "done").length}/{l.items.length} done</span>
              </summary>
              <ul className="mt-3 space-y-1.5">{l.items.map((i) => (
                <li key={i.key} className={`flex items-center gap-3 text-sm ${i.status === "done" ? "text-muted-foreground" : ""}`}>
                  <StatusIcon s={i.status} /><span className={`min-w-0 flex-1 truncate ${i.status === "done" ? "line-through" : ""}`}>{i.title}</span>
                  <PatternChip>{i.pattern}</PatternChip><DiffPill d={i.difficulty} />{i.status !== "done" && <OpenLink r={i} />}
                </li>
              ))}</ul>
            </details>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
