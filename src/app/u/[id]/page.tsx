import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ExternalLink, ShieldCheck, Star } from "lucide-react";
import { createAdmin } from "@/lib/supabase/server";
import { getUnified } from "@/lib/analytics/unified";
import { BentoCard, BentoGrid, GradientText, PlatformBadge, Ring, StatCard } from "@/components/kit";
import { CopyLink } from "@/components/profile-public/copy-link";
import { PublicHeatmap } from "@/components/profile-public/heatmap";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Non-sensitive fields only: no email, no cgpa.
const load = async (id: string) => {
  if (!UUID.test(id)) return null;
  const a = createAdmin();
  const { data: p } = await a.from("profiles").select("full_name, college, branch, year, target_roles").eq("id", id).maybeSingle();
  if (!p) return null;
  const [{ data: projects }, { data: reqs }] = await Promise.all([
    a.from("projects").select("title, description, tech_stack, github_url").eq("user_id", id).order("created_at", { ascending: false }).limit(6),
    a.from("interview_requests").select("id").eq("student_id", id),
  ]);
  const { data: scores } = reqs?.length ? await a.from("interview_scores").select("rubric").in("request_id", reqs.map((r) => r.id)) : { data: [] };
  const avgs = (scores ?? []).map((s) => Object.values((s.rubric ?? {}) as Record<string, number>).filter((v) => typeof v === "number")).filter((v) => v.length).map((v) => v.reduce((x, y) => x + y, 0) / v.length);
  return { p, projects: projects ?? [], interviewAvg: avgs.length ? avgs.reduce((x, y) => x + y, 0) / avgs.length : null, interviewCount: avgs.length };
};

export async function generateMetadata({ params }: PageProps<"/u/[id]">): Promise<Metadata> {
  const d = await load((await params).id);
  if (!d) return { title: "Profile not found" };
  const u = await getUnified((await params).id);
  const title = `${d.p.full_name ?? "Student"} · PlacePrep readiness ${u.readiness}/100`;
  const description = `${u.totals.solved} problems solved, ${u.totals.contributions} GitHub contributions, ${u.totals.activeDays} active days. Verified from LeetCode, Codeforces and GitHub.`;
  return { title, description, openGraph: { title, description, type: "profile", siteName: "PlacePrep" }, twitter: { card: "summary", title, description } };
}

export default async function PublicProfile({ params }: PageProps<"/u/[id]">) {
  const { id } = await params;
  const d = await load(id);
  if (!d) notFound();
  const u = await getUnified(id);
  const { leetcode: lc, codeforces: cf, github: gh } = u.platforms;
  const topTopics = [...u.topics].sort((a, b) => b.score - a.score).filter((t) => t.total > 0).slice(0, 6);
  const fetched = [lc, cf, gh].filter(Boolean).map((r) => r!.fetchedAt).sort().at(-1);
  const sub = [d.p.college, d.p.branch, d.p.year ? `Year ${d.p.year}` : null].filter(Boolean).join(" · ");
  const name = d.p.full_name ?? "Student";

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-[-12rem] -z-10 h-[28rem] w-[56rem] -translate-x-1/2 rounded-full bg-primary/25 blur-[120px]" />
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <nav className="flex items-center justify-between text-sm">
          <Link href="/" className="font-semibold">PlacePrep</Link>
          <CopyLink />
        </nav>

        <header className="glass fade-up flex flex-wrap items-center justify-between gap-6 p-6 sm:p-8">
          <div className="min-w-0">
            <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-5xl"><GradientText>{name}</GradientText></h1>
            {sub && <p className="mt-2 text-muted-foreground">{sub}</p>}
            {!!d.p.target_roles?.length && <p className="mt-1 text-sm text-muted-foreground">Targeting {d.p.target_roles.join(", ")}</p>}
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-success/30 bg-success/10 px-3 py-1 text-xs text-success">
              <ShieldCheck className="size-3.5" /> Verified from LeetCode, Codeforces and GitHub APIs{fetched && ` · fetched ${new Date(fetched).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}`}
            </div>
          </div>
          <div className="flex flex-col items-center gap-1">
            <Ring value={u.readiness} size={140} stroke={12}><div><div className="text-4xl font-semibold tabular-nums">{u.readiness}</div><div className="text-xs text-muted-foreground">readiness</div></div></Ring>
          </div>
        </header>

        <div className="grid gap-4 sm:grid-cols-3">
          {lc && <PlatformCard p="leetcode" href={`https://leetcode.com/u/${lc.data.handle}`} handle={lc.data.handle} lines={[[`${lc.data.solved.all}`, "solved"], [`${lc.data.solved.hard}`, "hard"], [lc.data.contest?.rating ? `${Math.round(lc.data.contest.rating)}` : "-", "contest"]]} />}
          {cf && <PlatformCard p="codeforces" href={`https://codeforces.com/profile/${cf.data.handle}`} handle={cf.data.handle} lines={[[`${cf.data.rating ?? "-"}`, cf.data.rank ?? "rating"], [`${cf.data.maxRating ?? "-"}`, "max"], [`${cf.data.solved}`, "solved"]]} />}
          {gh && <PlatformCard p="github" href={`https://github.com/${gh.data.handle}`} handle={gh.data.handle} lines={[[`${gh.data.publicRepos}`, "repos"], [`${gh.data.stars}`, "stars"], [`${gh.data.contributions?.total ?? gh.data.activeDays}`, gh.data.contributions ? "contributions" : "active days"]]} />}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Problems solved" value={u.totals.solved} />
          <StatCard label="Active days" value={u.totals.activeDays} hint={`${u.totals.longestStreak}-day best streak`} />
          <StatCard label="Contests" value={u.totals.contests} />
          <StatCard label="Mock interview avg" value={d.interviewAvg ? d.interviewAvg.toFixed(1) : "-"} suffix={d.interviewAvg ? " / 5" : ""} hint={d.interviewCount ? `${d.interviewCount} scored` : "none yet"} />
        </div>

        <BentoGrid>
          <BentoCard span={7} title="Activity across all sources"><PublicHeatmap days={u.calendar} /></BentoCard>
          <BentoCard span={5} title="Strongest topics">
            {topTopics.length ? <ul className="space-y-2.5">{topTopics.map((t) => (
              <li key={t.slug}><div className="flex justify-between text-sm"><span>{t.name}</span><span className="tabular-nums text-muted-foreground">{t.total} solved</span></div>
                <div className="mt-1 h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-gradient" style={{ width: `${t.score}%` }} /></div></li>
            ))}</ul> : <p className="text-sm text-muted-foreground">No topic data yet.</p>}
          </BentoCard>
          {gh && !!gh.data.topRepos.length && (
            <BentoCard span={d.projects.length ? 6 : 12} title="Top GitHub repositories">
              <ul className="space-y-3">{gh.data.topRepos.slice(0, 4).map((r) => (
                <li key={r.name}><a href={r.url} target="_blank" rel="noreferrer" className="group block">
                  <div className="flex items-center justify-between gap-2"><span className="font-medium group-hover:text-primary">{r.name}</span><span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Star className="size-3" />{r.stars}{r.language && ` · ${r.language}`}</span></div>
                  {r.description && <p className="line-clamp-1 text-sm text-muted-foreground">{r.description}</p>}
                </a></li>
              ))}</ul>
            </BentoCard>
          )}
          {!!d.projects.length && (
            <BentoCard span={gh?.data.topRepos.length ? 6 : 12} title="Projects">
              <ul className="space-y-3">{d.projects.map((p) => (
                <li key={p.title}>
                  <div className="flex items-center gap-2 font-medium">{p.title}{p.github_url && /^https?:\/\//.test(p.github_url) && <a href={p.github_url} target="_blank" rel="noreferrer" aria-label="Source"><ExternalLink className="size-3.5 text-muted-foreground" /></a>}</div>
                  {p.description && <p className="line-clamp-2 text-sm text-muted-foreground">{p.description}</p>}
                  {!!p.tech_stack?.length && <div className="mt-1 flex flex-wrap gap-1">{p.tech_stack.map((t: string) => <span key={t} className="rounded-full bg-white/8 px-2 py-0.5 text-xs">{t}</span>)}</div>}
                </li>
              ))}</ul>
            </BentoCard>
          )}
        </BentoGrid>
        <p className="pb-6 text-center text-xs text-muted-foreground">Generated by PlacePrep from public LeetCode, Codeforces and GitHub data.</p>
      </div>
    </div>
  );
}

function PlatformCard({ p, href, handle, lines }: { p: "leetcode" | "codeforces" | "github"; href: string; handle: string; lines: string[][] }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="glass lift fade-up block p-4">
      <div className="flex items-center justify-between"><PlatformBadge platform={p} /><ExternalLink className="size-3.5 text-muted-foreground" /></div>
      <div className="mt-2 text-sm text-muted-foreground">@{handle}</div>
      <div className="mt-3 grid grid-cols-3 gap-2">{lines.map(([v, l]) => <div key={l}><div className="text-xl font-semibold tabular-nums">{v}</div><div className="truncate text-xs text-muted-foreground">{l}</div></div>)}</div>
    </a>
  );
}
