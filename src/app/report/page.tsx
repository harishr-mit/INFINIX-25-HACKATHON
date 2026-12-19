import { createClient } from "@/lib/supabase/server";
import { getUnified } from "@/lib/analytics/unified";
import { aptitudeAreas, interviewSummary } from "@/lib/analytics/readiness";
import { PrintButton } from "@/components/report/print-button";

export const metadata = { title: "Placement readiness report" };

const H = ({ children }: { children: React.ReactNode }) => <h2 className="mb-2 mt-5 border-b border-neutral-300 pb-1 text-xs font-bold uppercase tracking-wider text-neutral-600">{children}</h2>;

export default async function Report() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [u, prof, proj] = await Promise.all([
    getUnified(),
    sb.from("profiles").select("full_name, college, branch, year, cgpa, target_roles, target_companies").eq("id", user!.id).single().then((r) => r.data),
    sb.from("projects").select("title, description, tech_stack, status, github_url").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(4).then((r) => r.data ?? []),
  ]);
  const { leetcode: lc, codeforces: cf, github: gh } = u.platforms;
  const iv = interviewSummary(u.builtin.ds);
  const apt = aptitudeAreas(u.builtin.ds).filter((a) => a.attempts > 0);
  const byScore = [...u.topics].sort((a, b) => b.score - a.score);
  const strong = byScore.slice(0, 4), weak = byScore.filter((t) => t.score < 50).slice(-4).reverse();
  const recs = u.insights.filter((i) => i.kind !== "strength").slice(0, 6);
  const rows: [string, string][] = [
    ["LeetCode", lc ? `${lc.data.solved.all} solved (E ${lc.data.solved.easy} / M ${lc.data.solved.medium} / H ${lc.data.solved.hard})${lc.data.contest?.rating ? `, contest rating ${Math.round(lc.data.contest.rating)}` : ""}` : "Not connected"],
    ["Codeforces", cf ? `${cf.data.solved} solved, rating ${cf.data.rating ?? "unrated"} (max ${cf.data.maxRating ?? "n/a"}), ${cf.data.contests} contests` : "Not connected"],
    ["GitHub", gh ? `${gh.data.publicRepos} repos, ${gh.data.stars} stars, ${gh.data.contributions?.total ?? gh.data.activeDays} contributions` : "Not connected"],
    ["Consistency", `${u.totals.activeDays} active days, current streak ${u.totals.currentStreak}, longest ${u.totals.longestStreak}`],
  ];

  return (
    <div className="mx-auto max-w-[210mm]">
      <style>{`@media print {
        aside, body > header, header.fixed, nav, .cursor-glow, [data-print-hide] { display: none !important; }
        html, body { background: #fff !important; } main { padding: 0 !important; }
        .paper { box-shadow: none !important; padding: 0 !important; width: 100% !important; min-height: 0 !important; }
        .paper section { break-inside: avoid; } @page { size: A4; margin: 14mm; }
      }`}</style>
      <div className="mb-4 flex items-center justify-between print:hidden"><p className="text-sm text-muted-foreground">Printable one-pager. Use Download PDF and choose &quot;Save as PDF&quot;.</p><PrintButton /></div>
      <article className="paper min-h-[297mm] w-[210mm] max-w-full bg-white p-[14mm] text-sm text-neutral-900 shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b-2 border-neutral-900 pb-3">
          <div>
            <h1 className="text-2xl font-bold">{prof?.full_name ?? user?.email}</h1>
            <p className="text-neutral-600">{[prof?.college, prof?.branch, prof?.year ? `Year ${prof.year}` : null, prof?.cgpa ? `CGPA ${prof.cgpa}` : null].filter(Boolean).join(" · ") || "Profile details not filled in"}</p>
            {!!prof?.target_roles?.length && <p className="mt-1">Target roles: <b>{prof.target_roles.join(", ")}</b></p>}
            {!!prof?.target_companies?.length && <p>Target companies: {prof.target_companies.join(", ")}</p>}
          </div>
          <div className="text-right"><div className="text-xs uppercase tracking-wider text-neutral-500">Placement readiness</div><div className="text-5xl font-bold leading-none">{u.readiness}<span className="text-lg text-neutral-500">/100</span></div><div className="mt-1 text-xs text-neutral-500">{new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</div></div>
        </header>

        <section><H>Readiness breakdown</H>
          <table className="w-full text-left"><thead><tr className="text-xs text-neutral-500"><th className="py-1">Area</th><th>Score</th><th>Weight</th><th>Detail</th></tr></thead>
            <tbody>{u.breakdown.map((b) => <tr key={b.key} className="border-t border-neutral-200"><td className="py-1 font-medium">{b.label}</td><td className="tabular-nums">{Math.round(b.score)}</td><td className="tabular-nums">{Math.round(b.weight * 100)}%</td><td className="text-neutral-600">{b.detail}</td></tr>)}</tbody></table>
        </section>

        <section><H>Platform stats</H>
          <dl className="grid grid-cols-[7rem_1fr] gap-y-1">{rows.map(([k, v]) => <><dt key={k} className="font-medium">{k}</dt><dd key={k + "v"} className="text-neutral-700">{v}</dd></>)}</dl>
        </section>

        <section><H>Topic coverage</H>
          <div className="grid grid-cols-2 gap-6">
            <div><div className="mb-1 text-xs font-semibold text-emerald-700">Strongest</div>{strong.map((t) => <div key={t.slug} className="flex justify-between"><span>{t.name}</span><span className="tabular-nums text-neutral-600">{t.total} solved · {t.score}</span></div>)}</div>
            <div><div className="mb-1 text-xs font-semibold text-red-700">Needs work</div>{weak.length ? weak.map((t) => <div key={t.slug} className="flex justify-between"><span>{t.name}</span><span className="tabular-nums text-neutral-600">{t.total} solved · {t.score}</span></div>) : <span className="text-neutral-600">No weak topics</span>}</div>
          </div>
        </section>

        <section><H>Interviews and aptitude</H>
          <p>{iv.count ? `${iv.count} mock interview${iv.count > 1 ? "s" : ""}, average rubric score ${iv.average}/5.` : "No mock interviews completed yet."}</p>
          <p className="text-neutral-700">{apt.length ? apt.map((a) => `${a.label} ${a.accuracy}% (${a.attempts} quizzes)`).join(" · ") : "No aptitude quizzes taken yet."}</p>
        </section>

        {proj.length > 0 && <section><H>Top projects</H>
          <ul className="space-y-1.5">{proj.map((p) => <li key={p.title}><b>{p.title}</b>{p.tech_stack?.length ? <span className="text-neutral-600"> · {p.tech_stack.join(", ")}</span> : null}{p.description && <div className="text-neutral-700">{p.description}</div>}</li>)}</ul>
        </section>}

        <section><H>Recommendations</H>
          {recs.length ? <ul className="list-disc space-y-1 pl-5">{recs.map((r) => <li key={r.text}>{r.text}</li>)}</ul> : <p className="text-neutral-600">No open recommendations. Keep going.</p>}
        </section>
      </article>
    </div>
  );
}
