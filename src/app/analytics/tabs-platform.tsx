import { Activity, Award, BarChart3, Code2, Flame, GitBranch, GitPullRequest, Globe, History, Languages, ListChecks, Medal, Star, Target, TrendingUp, Trophy } from "lucide-react";
import { BentoGrid, Ring, StatCard } from "@/components/kit";
import { ColsC, DonutC, LineC } from "@/components/analytics/charts";
import { BarList, CalHeat, NoData, Panel, fmtDate, niceAxis, pct, sum } from "@/components/analytics/parts";
import type { Ctx } from "./ctx";

const DIFF = [["easy", "Easy", "var(--chart-3)"], ["medium", "Medium", "var(--chart-4)"], ["hard", "Hard", "var(--chart-5)"]] as const;
const ago = (iso: string) => { const d = Math.floor((Date.now() - +new Date(iso)) / 86400000); return d < 1 ? "today" : d < 31 ? `${d}d ago` : d < 365 ? `${Math.floor(d / 30)}mo ago` : `${Math.floor(d / 365)}y ago`; };

export function LeetCode({ u }: Ctx) {
  const lc = u.platforms.leetcode?.data;
  if (!lc) return <BentoGrid><Panel span={12} title="LeetCode" icon={Code2} empty="LeetCode" /></BentoGrid>;
  const sweet = lc.solved.all ? [...DIFF].sort((a, b) => lc.solved[b[0]] - lc.solved[a[0]])[0] : null;
  const levels = (["fundamental", "intermediate", "advanced"] as const).map((l) => ({ l, tags: lc.tags.filter((t) => t.level === l).sort((a, b) => b.solved - a.solved) }));
  const hist = lc.contestHistory.map((c) => ({ x: new Date(c.ts * 1000).toLocaleDateString("en-GB", { month: "short", year: "2-digit" }), y: Math.round(c.rating), label: `${c.title}: rank ${c.ranking}` }));
  const topTag = [...lc.tags].sort((a, b) => b.solved - a.solved)[0];
  const lowLevel = levels.map((x) => ({ l: x.l, n: sum(x.tags.map((t) => t.solved)) }));
  const langs = lc.languages.slice(0, 8);
  const acc = lc.submissionsBy.filter((s) => s.submissions > 0);
  return (
    <BentoGrid>
      <div className="grid gap-4 sm:col-span-6 sm:grid-cols-2 lg:col-span-12 lg:grid-cols-4">
        <StatCard label="Solved" value={lc.solved.all} suffix={`/${lc.totals.all}`} icon={Code2} hint={`${pct(lc.solved.all, lc.totals.all)}% of the problem set`} />
        <StatCard label="Global ranking" value={lc.ranking ?? "n/a"} icon={Medal} hint={lc.ranking ? "lower is better" : undefined} />
        <StatCard label="Acceptance" value={lc.acceptanceRate ?? 0} suffix="%" icon={Target} hint="of all submissions" />
        <StatCard label="Contest rating" value={lc.contest?.rating ? Math.round(lc.contest.rating) : "n/a"} icon={Trophy} hint={lc.contest?.topPercentage ? `top ${lc.contest.topPercentage}%` : `${lc.contest?.attended ?? 0} contests`} />
      </div>

      <Panel span={7} title="Solved vs total by difficulty" icon={Target} caption={sweet ? `${sweet[1]} is your sweet spot: ${pct(lc.solved[sweet[0]], lc.solved.all)}% of solves.` : undefined}>
        <div className="flex flex-wrap items-center justify-around gap-4 py-2">
          {DIFF.map(([k, label, color]) => (
            <div key={k} className="text-center">
              <Ring value={pct(lc.solved[k], lc.totals[k])} size={104} stroke={9}><div><div className="text-xl font-semibold tabular-nums">{lc.solved[k]}</div><div className="text-[10px] text-muted-foreground">/ {lc.totals[k]}</div></div></Ring>
              <div className="mt-1 text-xs font-medium" style={{ color }}>{label}</div>
            </div>
          ))}
        </div>
      </Panel>
      <Panel span={5} title="Beats & acceptance by difficulty" icon={BarChart3} caption={acc.length ? `Overall acceptance ${lc.acceptanceRate ?? "n/a"}%. ${Object.entries(lc.beatsPercentage).filter(([, v]) => v != null).length ? "Beats % = share of users you out-solve." : ""}` : undefined}>
        <BarList max={100} unit="%" items={DIFF.map(([k, label, color]) => ({ label: `Beats (${label})`, value: Math.round(lc.beatsPercentage[k] ?? 0), color }))} />
        {acc.length > 0 && <div className="mt-3"><BarList max={100} unit="%" color="var(--chart-2)" items={acc.map((s) => ({ label: `Accept (${s.difficulty})`, value: pct(s.count, s.submissions), sub: `${s.count}/${s.submissions}` }))} /></div>}
      </Panel>

      <Panel span={12} title="Tag breakdown by level" icon={ListChecks} caption={topTag ? `Most-solved tag: ${topTag.tag} (${topTag.solved}). Fundamental ${lowLevel[0].n} · intermediate ${lowLevel[1].n} · advanced ${lowLevel[2].n}.` : undefined}>
        <div className="grid gap-6 lg:grid-cols-3">
          {levels.map(({ l, tags }, i) => (
            <div key={l}><div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{l}</div>
              <BarList color={["var(--chart-3)", "var(--chart-2)", "var(--chart-5)"][i]} items={tags.slice(0, 8).map((t) => ({ label: t.tag, value: t.solved }))} /></div>
          ))}
        </div>
      </Panel>

      <Panel span={7} title="Contest rating history" icon={TrendingUp}
        caption={lc.contestHistory.length ? `Peak ${Math.max(...hist.map((h) => h.y))}, now ${hist[hist.length - 1].y}${lc.contest?.topPercentage ? `, top ${lc.contest.topPercentage}% globally` : ""}.` : undefined}>
        {hist.length ? <LineC data={hist} name="Rating" color="var(--chart-4)" {...niceAxis(hist.map((h) => h.y))} /> : <NoData text="No contests attended yet" />}
      </Panel>
      <Panel span={5} title="Recent accepted" icon={History} caption={lc.recentAc[0] ? `Latest AC: ${lc.recentAc[0].title}.` : undefined}>
        {lc.recentAc.length ? (
          <ul className="max-h-60 space-y-1.5 overflow-y-auto pr-1 text-sm">
            {lc.recentAc.slice(0, 12).map((r, i) => <li key={i} className="flex justify-between gap-2"><a href={`https://leetcode.com/problems/${r.slug}`} target="_blank" rel="noreferrer" className="truncate hover:underline">{r.title}</a><span className="shrink-0 text-xs text-muted-foreground">{fmtDate(r.ts)}</span></li>)}
          </ul>
        ) : <NoData />}
      </Panel>

      <Panel span={12} title="Submission calendar" icon={Activity} caption={`${lc.totalActiveDays} active days, current streak ${lc.streak}, longest ${lc.maxStreak}.`}>
        <CalHeat days={lc.calendar} unit="submissions" />
      </Panel>

      <Panel span={6} title="Languages" icon={Languages} caption={langs[0] ? `${langs[0].language} is ${pct(langs[0].solved, sum(langs.map((l) => l.solved)))}% of language-tagged solves.` : undefined}>
        <BarList color="var(--chart-6)" items={langs.map((l) => ({ label: l.language, value: l.solved }))} />
      </Panel>
      <Panel span={6} title="Badges" icon={Award} caption={lc.badges.length ? `${lc.badges.length} badge${lc.badges.length === 1 ? "" : "s"} earned.` : undefined}>
        {lc.badges.length ? <div className="flex flex-wrap gap-2">{lc.badges.map((b, i) => <span key={i} className="rounded-full bg-white/8 px-3 py-1 text-xs"><Star className="mr-1 inline size-3 text-warning" />{b.name}{b.ts ? ` · ${b.ts}` : ""}</span>)}</div> : <NoData text="No badges yet" />}
      </Panel>
    </BentoGrid>
  );
}

// Codeforces rank bands (lower bound, colour); the top band extends to the chart max.
const BANDS = [[0, "Newbie", "oklch(0.7 0 0)"], [1200, "Pupil", "oklch(0.7 0.17 150)"], [1400, "Specialist", "oklch(0.78 0.12 195)"], [1600, "Expert", "oklch(0.62 0.2 260)"], [1900, "Candidate master", "oklch(0.62 0.24 305)"], [2100, "Master", "oklch(0.78 0.16 65)"], [2400, "Grandmaster", "oklch(0.62 0.24 25)"]] as const;
const bandColor = (r: number) => [...BANDS].reverse().find(([lo]) => r >= lo)![2];
const VERDICT: Record<string, [string, string]> = { OK: ["Accepted", "var(--success)"], WRONG_ANSWER: ["Wrong answer", "var(--destructive)"], TIME_LIMIT_EXCEEDED: ["Time limit", "var(--warning)"], RUNTIME_ERROR: ["Runtime error", "var(--chart-5)"], MEMORY_LIMIT_EXCEEDED: ["Memory limit", "var(--chart-6)"], COMPILATION_ERROR: ["Compile error", "var(--chart-2)"] };

export function Codeforces({ u }: Ctx) {
  const cf = u.platforms.codeforces?.data;
  if (!cf) return <BentoGrid><Panel span={12} title="Codeforces" icon={Code2} empty="Codeforces" /></BentoGrid>;
  const hist = cf.ratingHistory.map((r) => ({ x: new Date(r.ts * 1000).toLocaleDateString("en-GB", { month: "short", year: "2-digit" }), y: r.newRating, label: `${r.name} (${r.delta >= 0 ? "+" : ""}${r.delta})` }));
  const ax = niceAxis(hist.map((h) => h.y), 200, [cf.maxRating ?? 0, 1200, 1400]), [bottom, top] = ax.domain;
  const bands = BANDS.map(([lo, , color], i) => ({ from: lo, to: BANDS[i + 1]?.[0] ?? top, color })).filter((b) => b.to > bottom && b.from < top);
  const rated = cf.solvedByRating.filter((r) => r.rating > 0).map((r) => ({ name: String(r.rating), value: r.solved, color: bandColor(r.rating) }));
  const unrated = cf.solvedByRating.find((r) => r.rating === 0)?.solved ?? 0;
  const topBucket = [...rated].sort((a, b) => b.value - a.value)[0];
  const tags = cf.solvedByTag.slice(0, 14);
  const verdicts = cf.verdicts.slice(0, 7).map((v) => ({ name: VERDICT[v.verdict]?.[0] ?? v.verdict.replace(/_/g, " ").toLowerCase(), value: v.count, color: VERDICT[v.verdict]?.[1] }));
  const ok = cf.verdicts.find((v) => v.verdict === "OK")?.count ?? 0;
  return (
    <BentoGrid>
      <div className="grid gap-4 sm:col-span-6 sm:grid-cols-2 lg:col-span-12 lg:grid-cols-5">
        <StatCard label="Rating" value={cf.rating ?? 0} icon={TrendingUp} hint={cf.rank ?? "unrated"} />
        <StatCard label="Max rating" value={cf.maxRating ?? 0} icon={Trophy} hint={cf.maxRank ?? undefined} />
        <StatCard label="Solved" value={cf.solved} icon={Code2} hint={`${cf.totalSubmissions} submissions`} />
        <StatCard label="Contests" value={cf.contests} icon={Medal} hint={cf.bestRank ? `best rank ${cf.bestRank}` : undefined} />
        <StatCard label="Acceptance" value={pct(ok, cf.totalSubmissions)} suffix="%" icon={Target} hint="OK verdicts" />
      </div>

      <Panel span={8} title="Rating history" icon={TrendingUp} caption={hist.length ? `${cf.rank ?? "Unrated"}${cf.maxRating ? `, peak ${cf.maxRating}` : ""}; biggest jump +${cf.maxUp ?? 0}, biggest drop ${cf.maxDown ?? 0}.` : undefined}>
        {hist.length ? <LineC data={hist} name="Rating" color="var(--chart-6)" bands={bands} domain={ax.domain} ticks={ax.ticks} height={280} /> : <NoData text="No rated contests yet" />}
      </Panel>
      <Panel span={4} title="Contest stats" icon={Flame} caption="Rating moves per contest.">
        <dl className="grid grid-cols-2 gap-2 text-center text-sm">
          {[["Contests", cf.contests], ["Best rank", cf.bestRank ?? "n/a"], ["Biggest gain", `+${cf.maxUp ?? 0}`], ["Biggest drop", cf.maxDown ?? 0], ["Friends of", cf.friendOf], ["Contribution", cf.contribution]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-white/5 p-3"><dd className="text-xl font-semibold tabular-nums">{v}</dd><dt className="text-[11px] text-muted-foreground">{k}</dt></div>
          ))}
        </dl>
      </Panel>

      <Panel span={7} title="Solved by problem rating" icon={BarChart3} caption={topBucket ? `Most solves sit at ${topBucket.name} (${topBucket.value})${unrated ? `; ${unrated} unrated` : ""}. Push ${Number(topBucket.name) + 200}+ to grow.` : undefined}>
        {rated.length ? <ColsC data={rated} series={[{ key: "value", name: "Solved" }]} x="name" /> : <NoData />}
      </Panel>
      <Panel span={5} title="Verdicts" icon={ListChecks} caption={`${pct(ok, cf.totalSubmissions)}% of ${cf.totalSubmissions} submissions were accepted.`}>
        {verdicts.length ? <DonutC data={verdicts} /> : <NoData />}
      </Panel>

      <Panel span={7} title="Solved by tag" icon={ListChecks} caption={tags[0] ? `${tags[0].tag} leads with ${tags[0].solved} solves${tags.length > 3 ? `; ${tags[tags.length - 1].tag} trails at ${tags[tags.length - 1].solved}` : ""}.` : undefined}>
        <BarList color="var(--chart-6)" items={tags.map((t) => ({ label: t.tag, value: t.solved }))} />
      </Panel>
      <Panel span={5} title="Languages" icon={Languages} caption={cf.languages[0] ? `${cf.languages[0].language}: ${pct(cf.languages[0].submissions, cf.totalSubmissions)}% of submissions.` : undefined}>
        <BarList color="var(--chart-1)" items={cf.languages.slice(0, 8).map((l) => ({ label: l.language, value: l.submissions, sub: `${l.solved} solved` }))} />
      </Panel>

      <Panel span={12} title="Activity calendar (accepted)" icon={Activity} caption={`${cf.totalActiveDays} active days, streak ${cf.streak}, longest ${cf.maxStreak}.`}>
        <CalHeat days={cf.acCalendar} unit="accepted" />
      </Panel>
      <Panel span={12} title="Recently solved" icon={History} caption={cf.recentSolved[0] ? `Latest: ${cf.recentSolved[0].name}.` : undefined}>
        <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
          {cf.recentSolved.slice(0, 10).map((r, i) => <li key={i} className="flex justify-between gap-2"><span className="truncate">{r.contestId}{r.index} · {r.name}</span><span className="shrink-0 text-xs text-muted-foreground">{r.rating ? `${r.rating} · ` : ""}{fmtDate(r.ts)}</span></li>)}
        </ul>
      </Panel>
    </BentoGrid>
  );
}

const STATUS_COLOR: Record<string, string> = { completed: "var(--success)", active: "var(--chart-2)", idea: "var(--chart-4)" };

export function GitHub({ u, projects, milestones }: Ctx) {
  const gh = u.platforms.github?.data;
  const bi = u.builtin.projects ?? [];
  const mile = (id: number) => { const m = milestones.filter((x) => x.project_id === id); return m.length ? `${m.filter((x) => x.done).length}/${m.length}` : "-"; };
  const stacks = new Map<string, number>(); projects.forEach((p) => (p.tech_stack ?? []).forEach((t) => stacks.set(t, (stacks.get(t) ?? 0) + 1)));
  const byStatus = projects.reduce<Record<string, number>>((m, p) => ({ ...m, [p.status ?? "active"]: (m[p.status ?? "active"] ?? 0) + 1 }), {});
  const ct = gh?.contributions;
  const split = ct ? [{ name: "Commits", value: ct.commits }, { name: "Pull requests", value: ct.pullRequests }, { name: "Issues", value: ct.issues }, { name: "Reviews", value: ct.reviews }].filter((x) => x.value > 0) : [];
  const langs = gh?.languages.slice(0, 7) ?? [];
  const langTotal = sum(langs.map((l) => l.bytes));
  return (
    <BentoGrid>
      {gh ? (
        <>
          <div className="grid gap-4 sm:col-span-6 sm:grid-cols-2 lg:col-span-12 lg:grid-cols-5">
            <StatCard label="Contributions" value={ct?.total ?? 0} icon={GitBranch} hint="last year" />
            <StatCard label="Stars earned" value={gh.stars} icon={Star} hint={`${gh.forks} forks`} />
            <StatCard label="Public repos" value={gh.publicRepos} icon={Globe} hint={`${gh.followers} followers`} />
            <StatCard label="Current streak" value={gh.streak} suffix=" d" icon={Flame} hint={`longest ${gh.maxStreak} d`} />
            <StatCard label="Active days" value={gh.activeDays} icon={Activity} />
          </div>
          <Panel span={12} title="Contribution calendar" icon={Activity} caption={`${gh.activeDays} active days; longest streak ${gh.maxStreak} days.`}>
            <CalHeat days={gh.calendar} unit="contributions" />
          </Panel>
          <Panel span={5} title="Commits, PRs, issues, reviews" icon={GitPullRequest} caption={ct && ct.total ? `${pct(ct.commits, ct.total)}% commits, ${pct(ct.pullRequests, ct.total)}% pull requests.` : "Add a GITHUB_TOKEN for contribution breakdown."}>
            {split.length ? <DonutC data={split} /> : <NoData text="No breakdown available" />}
          </Panel>
          <Panel span={7} title="Language distribution" icon={Languages} caption={langs[0] ? `${langs[0].language} is ${pct(langs[0].bytes, langTotal)}% of your code by size.` : undefined}>
            {langs.length ? <DonutC data={langs.map((l) => ({ name: l.language, value: l.bytes }))} /> : <NoData />}
          </Panel>
          <Panel span={12} title="Top repositories" icon={Star} caption={gh.topRepos[0] ? `${gh.topRepos[0].name} is your most-starred repo (${gh.topRepos[0].stars}).` : undefined}>
            {gh.topRepos.length ? (
              <div className="overflow-x-auto"><table className="w-full min-w-[34rem] text-sm">
                <thead><tr className="text-left text-xs text-muted-foreground"><th className="pb-2 font-medium">Repo</th><th className="pb-2 font-medium">Language</th><th className="pb-2 text-right font-medium">Stars</th><th className="pb-2 text-right font-medium">Forks</th><th className="pb-2 text-right font-medium">Last push</th></tr></thead>
                <tbody>{gh.topRepos.map((r) => <tr key={r.name} className="border-t border-white/6"><td className="py-1.5"><a href={r.url} target="_blank" rel="noreferrer" className="font-medium hover:underline">{r.name}</a></td><td>{r.language ?? "-"}</td><td className="text-right tabular-nums">{r.stars}</td><td className="text-right tabular-nums">{r.forks}</td><td className="text-right text-muted-foreground">{ago(r.pushedAt)}</td></tr>)}</tbody>
              </table></div>
            ) : <NoData />}
          </Panel>
          {gh.topics.length > 0 && <Panel span={12} title="Repo topics" icon={ListChecks} caption={`${gh.topics.length} distinct topics across your repos.`}><div className="flex flex-wrap gap-2">{gh.topics.slice(0, 20).map((t) => <span key={t.topic} className="rounded-full bg-white/8 px-3 py-1 text-xs">{t.topic} <span className="text-muted-foreground">{t.repos}</span></span>)}</div></Panel>}
        </>
      ) : <Panel span={12} title="GitHub" icon={GitBranch} empty="GitHub" />}

      <Panel span={12} title="PlacePrep projects" icon={Target} caption={projects.length ? `${projects.length} project${projects.length === 1 ? "" : "s"}; ${byStatus.completed ?? 0} completed, ${byStatus.active ?? 0} active. Top tech: ${[...stacks].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t).join(", ") || "none"}.` : `${bi.length} projects tracked.`}>
        {projects.length ? (
          <div className="overflow-x-auto"><table className="w-full min-w-[34rem] text-sm">
            <thead><tr className="text-left text-xs text-muted-foreground"><th className="pb-2 font-medium">Project</th><th className="pb-2 font-medium">Status</th><th className="pb-2 font-medium">Tech</th><th className="pb-2 text-right font-medium">Milestones</th></tr></thead>
            <tbody>{projects.map((p) => <tr key={p.id} className="border-t border-white/6"><td className="py-1.5 font-medium">{p.github_url ? <a href={p.github_url} target="_blank" rel="noreferrer" className="hover:underline">{p.title}</a> : p.title}</td><td><span className="rounded-full px-2 py-0.5 text-xs" style={{ color: STATUS_COLOR[p.status ?? "active"], background: "oklch(1 0 0 / 0.06)" }}>{p.status}</span></td><td className="text-muted-foreground">{(p.tech_stack ?? []).join(", ") || "-"}</td><td className="text-right tabular-nums">{mile(p.id)}</td></tr>)}</tbody>
          </table></div>
        ) : <NoData text="No projects yet. Add one on the Projects page." />}
      </Panel>
    </BentoGrid>
  );
}
