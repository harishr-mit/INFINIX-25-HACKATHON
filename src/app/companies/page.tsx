import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Building2, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getUnified } from "@/lib/analytics/unified";
import { askGemini } from "@/lib/ai/gemini";
import { COMPANIES, fallbackPlan, leetcodeTagHref, matchCompany, topicHref, type Company } from "@/lib/companies";
import { BentoCard, BentoGrid, EmptyState, PageShell, Ring, SectionHeader } from "@/components/kit";
import { GapRadar } from "@/components/companies/radar";

const tone = (v: number) => (v >= 70 ? "success" : v >= 45 ? "warning" : "danger") as "success" | "warning" | "danger";
const Avatar = ({ c, size = 40 }: { c: Company; size?: number }) => (
  <div className="grid shrink-0 place-items-center rounded-xl font-bold tracking-tight" style={{ width: size, height: size, background: `${c.color}26`, color: c.color, border: `1px solid ${c.color}55`, fontSize: size * 0.36 }}>{c.short}</div>
);

export default async function Companies({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c: sel } = await searchParams;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [u, { data: me }] = await Promise.all([getUnified(), sb.from("profiles").select("target_companies").eq("id", user!.id).single()]);
  const targets = ((me?.target_companies as string[] | null) ?? []).map((t) => t.toLowerCase());
  const isTarget = (c: Company) => targets.some((t) => t.includes(c.name.toLowerCase().split(" ")[0]) || c.name.toLowerCase().includes(t));
  const rows = COMPANIES.map((c) => ({ c, m: matchCompany(c, u), pinned: isTarget(c) }))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.m.match - a.m.match);
  const chosen = sel ? rows.find((r) => r.c.slug === sel) : undefined;
  if (sel && !chosen) notFound();

  return (
    <PageShell title="Target companies" subtitle="How close you are to each company's typical focus. Company profiles are approximate, based on public interview experiences.">
      {chosen && <Detail {...chosen} />}
      <BentoGrid>
        {rows.map(({ c, m, pinned }) => (
          <Link key={c.slug} href={`/companies?c=${c.slug}`} scroll={false} className={`glass lift fade-up flex items-center gap-3 p-4 sm:col-span-3 lg:col-span-4 ${chosen?.c.slug === c.slug ? "ring-2 ring-primary/70" : ""}`}>
            <Ring value={m.match} size={76} stroke={7} color={tone(m.match)}><span className="text-lg font-semibold tabular-nums">{m.match}%</span></Ring>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2"><Avatar c={c} size={26} /><span className="truncate font-medium">{c.name}</span></div>
              <div className="mt-1 text-xs text-muted-foreground">{pinned ? "Your target" : `Needs ~${c.minSolved} solved`}{m.gaps[0] ? ` · gap: ${m.gaps[0].name}` : ""}</div>
            </div>
          </Link>
        ))}
      </BentoGrid>
      {!chosen && <EmptyState icon={Building2} title="Pick a company" hint="Select a card to see your gap analysis, missing topics and a 4-week plan." />}
    </PageShell>
  );
}

async function Detail({ c, m }: { c: Company; m: ReturnType<typeof matchCompany> }) {
  const radar = m.focusTopics.map((t) => ({ topic: t.name, focus: t.weight * 10, you: Math.round(t.score) }));
  const prompt = `You are a placement coach. A student matches ${c.name} at ${m.match}%. Typical focus topics: ${m.focusTopics.map((t) => `${t.name} (importance ${t.weight}/10, student score ${Math.round(t.score)}/100)`).join(", ")}. Biggest gaps: ${m.gaps.slice(0, 4).map((g) => g.name).join(", ") || "none"}. Write ONE concise paragraph (max 90 words, plain text, no markdown) on how to close the gap in 4 weeks, week by week.`;
  const ai = await askGemini(prompt);
  const plan = ai?.trim() || fallbackPlan(c, m);
  return (
    <section className="scroll-mt-4 space-y-4" id="detail">
      <SectionHeader title={<span className="flex items-center gap-3"><Avatar c={c} size={32} />{c.name}</span>} description={`Match ${m.match}%: topics ${m.topic}% · volume ${m.volume}% · aptitude ${m.aptitude}% (importance ${Math.round(c.aptitude * 100)}%)`} />
      <BentoGrid>
        <BentoCard span={7} title="Company focus vs you">
          <GapRadar data={radar} color={c.color} />
          <p className="text-xs text-muted-foreground">Typical focus, approximate. Difficulty mix {c.mix[0]}/{c.mix[1]}/{c.mix[2]}% easy/medium/hard · Codeforces {c.cfHint}.</p>
        </BentoCard>
        <BentoCard span={5} title="Missing topics by impact">
          {m.gaps.length === 0 ? <p className="text-sm text-muted-foreground">No major gaps. Keep your mediums sharp.</p> : (
            <ul className="space-y-2">
              {m.gaps.slice(0, 6).map((g) => (
                <li key={g.slug} className="flex items-center justify-between gap-2 text-sm">
                  <div><div className="font-medium">{g.name}</div><div className="text-xs text-muted-foreground">you {Math.round(g.score)}/100 · importance {g.weight}/10</div></div>
                  <div className="flex gap-2 text-xs">
                    <Link href={topicHref(g.slug)} className="rounded-md border border-white/15 px-2 py-1 hover:bg-white/10">Practise</Link>
                    <a href={leetcodeTagHref(g.slug)} target="_blank" rel="noreferrer" className="inline-flex items-center rounded-md border border-white/15 px-2 py-1 hover:bg-white/10">LeetCode<ArrowUpRight className="size-3" /></a>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {m.extras.length > 0 && (
            <ul className="mt-3 space-y-1 border-t border-white/10 pt-3 text-xs text-muted-foreground">
              {m.extras.map((x) => <li key={x.label}>{x.label}: <span className="text-foreground">{x.have}{x.unit}</span> of ~{x.need}{x.unit} expected</li>)}
            </ul>
          )}
        </BentoCard>
        <BentoCard span={7} title="Close the gap in 4 weeks" icon={Sparkles} action={<span className="text-xs text-muted-foreground">{ai ? "Gemini" : "Quick plan"}</span>}>
          <p className="text-sm leading-relaxed">{plan}</p>
        </BentoCard>
        <BentoCard span={5} title="Typical rounds">
          <ol className="relative space-y-3 border-l border-white/15 pl-4">
            {c.rounds.map((r, i) => (
              <li key={i} className="text-sm"><span className="absolute -left-1.5 mt-1.5 size-3 rounded-full" style={{ background: c.color }} /><div className="font-medium">{r.name}</div><div className="text-xs text-muted-foreground">{r.note}</div></li>
            ))}
          </ol>
        </BentoCard>
      </BentoGrid>
    </section>
  );
}
