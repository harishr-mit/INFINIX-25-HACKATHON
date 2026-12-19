import Link from "next/link";
import { Crown, Medal } from "lucide-react";
import { BentoCard, BentoGrid, GradientText, PageShell, SectionHeader } from "@/components/kit";
import { interviewSummary } from "@/lib/analytics/readiness";
import { getUnified } from "@/lib/analytics/unified";
import { createAdmin, createClient } from "@/lib/supabase/server";

export const metadata = { title: "Leaderboard" };
type Row = { id: string; name: string; college: string | null; v: Record<string, number | null> };
const METRICS = [
  ["readiness", "Readiness", ""], ["solved", "Total solved", ""], ["cf", "CF rating", ""], ["lc", "LC contest rating", ""],
  ["streak", "Streak", "d"], ["active", "Active days", ""], ["interview", "Interview avg", "/5"],
] as const;
const MEDAL = ["text-amber-300", "text-slate-300", "text-orange-400"];

export default async function Leaderboard({ searchParams }: { searchParams: Promise<{ by?: string }> }) {
  const { by } = await searchParams;
  const key = METRICS.find((m) => m[0] === by)?.[0] ?? "readiness";
  const [sb, admin] = [await createClient(), createAdmin()];
  const [{ data: { user } }, { data: studs }] = await Promise.all([sb.auth.getUser(), admin.from("profiles").select("id, full_name, college").eq("role", "student")]);
  // Only name + college leave this page: no emails, no private fields.
  const rows: Row[] = await Promise.all((studs ?? []).map(async (s) => {
    const u = await getUnified(s.id).catch(() => null);
    const iv = u ? interviewSummary(u.builtin.ds) : null;
    return { id: s.id, name: s.full_name ?? "Student", college: s.college ?? null, v: {
      readiness: u?.readiness ?? null, solved: u?.totals.solved ?? null, cf: u?.platforms.codeforces?.data.rating ?? null,
      lc: u?.platforms.leetcode?.data.contest?.rating ? Math.round(u.platforms.leetcode.data.contest.rating) : null,
      streak: u?.totals.currentStreak ?? null, active: u?.totals.activeDays ?? null, interview: iv?.count ? iv.average : null } };
  }));
  const n = rows.length;
  const ranked = rows.filter((r) => r.v[key] != null).sort((a, b) => b.v[key]! - a.v[key]!);
  const unranked = rows.filter((r) => r.v[key] == null);
  const me = rows.find((r) => r.id === user?.id);
  const show = (x: number | null, k = key) => (x == null ? "–" : `${k === "readiness" ? Math.round(x) : x}${METRICS.find((m) => m[0] === k)![2]}`);
  // Percentile = share of the OTHER students you are ahead of (ties not counted ahead).
  const pct = (k: string) => { const mine = me?.v[k]; if (mine == null) return null; const others = rows.filter((r) => r.id !== me!.id && r.v[k] != null); return others.length ? { p: Math.round((others.filter((r) => r.v[k]! < mine).length / others.length) * 100), of: others.length + 1 } : null; };

  return (
    <PageShell title={<span className="flex items-center gap-2"><Crown className="size-6 text-primary" /><GradientText>Leaderboard</GradientText></span>} subtitle={`Cohort of ${n} students. Names and college only.`}>
      <nav className="flex flex-wrap gap-2">{METRICS.map(([k, label]) => (
        <Link key={k} href={`/leaderboard?by=${k}`} className={`rounded-full border px-3 py-1 text-sm ${k === key ? "bg-primary/20 text-foreground" : "text-muted-foreground hover:text-foreground"}`}>{label}</Link>
      ))}</nav>
      <div className="grid gap-3 sm:grid-cols-3">
        {ranked.slice(0, 3).map((r, i) => (
          <div key={r.id} className={`glass lift fade-up p-4 text-center ${i === 0 ? "sm:order-2 sm:-mt-2" : i === 1 ? "sm:order-1" : "sm:order-3"} ${r.id === user?.id ? "ring-2 ring-primary" : ""}`}>
            <Medal className={`mx-auto size-7 ${MEDAL[i]}`} />
            <div className="mt-1 text-xs text-muted-foreground">#{i + 1}</div>
            <div className="font-semibold">{r.name}</div><div className="truncate text-xs text-muted-foreground">{r.college ?? " "}</div>
            <div className="mt-2 text-3xl font-semibold tabular-nums">{show(r.v[key])}</div>
          </div>
        ))}
      </div>
      <BentoGrid>
        <BentoCard span={7}>
          <SectionHeader title="Ranking" description={`Sorted by ${METRICS.find((m) => m[0] === key)![1].toLowerCase()}`} />
          <table className="mt-3 w-full text-sm">
            <tbody>{[...ranked, ...unranked].map((r, i) => (
              <tr key={r.id} className={`border-t border-white/5 ${r.id === user?.id ? "bg-primary/10" : ""}`}>
                <td className="w-10 py-2 pl-2 text-muted-foreground">{r.v[key] == null ? "–" : i + 1}</td>
                <td>{r.name}{r.id === user?.id && <span className="ml-2 text-xs text-primary">you</span>}<div className="text-xs text-muted-foreground">{r.college}</div></td>
                <td className="pr-2 text-right font-medium tabular-nums">{show(r.v[key])}</td>
              </tr>))}</tbody>
          </table>
        </BentoCard>
        <BentoCard span={5}>
          <SectionHeader title="Where you stand" description={me ? `Share of the other ${n - 1} students you are ahead of` : "Sign in as a student to see your percentile"} />
          {me && <ul className="mt-3 space-y-3">{METRICS.map(([k, label]) => { const p = pct(k); return (
            <li key={k}>
              <div className="flex justify-between text-sm"><span>{label} <span className="text-muted-foreground">({show(me.v[k], k)})</span></span><span className="tabular-nums">{p ? `${p.p}%` : "no data"}</span></div>
              <div className="mt-1 h-1.5 rounded-full bg-white/10"><div className="bg-brand-gradient h-full rounded-full" style={{ width: `${p?.p ?? 0}%` }} /></div>
              {p && <div className="mt-0.5 text-[11px] text-muted-foreground">of a cohort of {p.of} with data</div>}
            </li>); })}</ul>}
        </BentoCard>
      </BentoGrid>
    </PageShell>
  );
}
