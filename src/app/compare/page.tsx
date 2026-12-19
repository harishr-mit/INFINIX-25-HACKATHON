import Link from "next/link";
import { GitCompareArrows, Trophy } from "lucide-react";
import { BentoCard, BentoGrid, EmptyState, GradientText, PageShell, SectionHeader } from "@/components/kit";
import { RatingOverlay, TopicRadar } from "@/components/compare/charts";
import { CANON_TOPICS, topicScore } from "@/lib/analytics/topics";
import { getUnified, type Unified } from "@/lib/analytics/unified";
import { cleanHandle, metrics, topicCounts, verdict, winner, type Plat } from "@/lib/compare";
import { getAllPlatforms } from "@/lib/integrations";
import { createAdmin, createClient } from "@/lib/supabase/server";

export const metadata = { title: "Compare" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EXAMPLES = [
  { name: "Ankita809 / Manoor08 / SarthakRout", lc: "Ankita809", cf: "Manoor08", gh: "SarthakRout" },
  { name: "VedanshAgarwal / lalitt", lc: "VedanshAgarwal", cf: "lalitt", gh: "prasanth-nature" },
];
const plat = (p: Unified["platforms"]): Plat => ({ lc: p.leetcode?.data ?? null, cf: p.codeforces?.data ?? null, gh: p.github?.data ?? null });
type SP = Record<string, string | string[] | undefined>;
const first = (v: SP[string]) => (Array.isArray(v) ? v[0] : v);
const fmt = (n: number | null) => (n == null ? "–" : n.toLocaleString());

export default async function Compare({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const admin = createAdmin();
  const { data: students } = await admin.from("profiles").select("id, full_name").eq("role", "student").order("full_name");
  const cohort = (students ?? []).filter((s) => s.id !== user?.id);

  const lc = cleanHandle(sp.lc), cf = cleanHandle(sp.cf), gh = cleanHandle(sp.gh);
  const withId = first(sp.with) && UUID.test(first(sp.with)!) ? first(sp.with)! : undefined;
  const asked = Boolean(lc || cf || gh || withId);
  const bad = ([["lc", sp.lc], ["cf", sp.cf], ["gh", sp.gh]] as const).filter(([, v]) => first(v) && !cleanHandle(v)).map(([k]) => k);

  let res: { me: Plat; them: Plat; themName: string; meName: string } | null = null;
  if (asked) {
    const [mine, theirs, myName] = await Promise.all([
      getUnified().then((u) => plat(u.platforms)).catch((): Plat => ({ lc: null, cf: null, gh: null })),
      withId ? getUnified(withId).then((u) => plat(u.platforms)) : getAllPlatforms({ leetcode: lc, codeforces: cf, github: gh }).then((p) => plat({ leetcode: p.leetcode, codeforces: p.codeforces, github: p.github })),
      user ? admin.from("profiles").select("full_name").eq("id", user.id).maybeSingle().then((r) => r.data?.full_name as string | undefined) : undefined,
    ]);
    res = { me: mine, them: theirs, meName: myName?.split(" ")[0] ?? "You", themName: withId ? (cohort.find((s) => s.id === withId)?.full_name?.split(" ")[0] ?? "Classmate") : (lc ?? cf ?? gh ?? "Them") };
  }

  return (
    <PageShell title={<span className="flex items-center gap-2"><GitCompareArrows className="size-6 text-primary" /><GradientText>Compare</GradientText></span>} subtitle="You vs a friend, a role model or a classmate. Public stats only.">
      <form method="get" className="glass grid gap-3 p-4 sm:grid-cols-5">
        {([["lc", "LeetCode handle", lc], ["cf", "Codeforces handle", cf], ["gh", "GitHub handle", gh]] as const).map(([n, label, v]) => (
          <label key={n} className="text-xs text-muted-foreground">{label}
            <input name={n} defaultValue={v} maxLength={40} pattern="[A-Za-z0-9_.\-]{1,40}" placeholder="optional" className="mt-1 w-full rounded-lg border bg-background/50 px-3 py-2 text-sm text-foreground" />
          </label>
        ))}
        <label className="text-xs text-muted-foreground">or a classmate
          <select name="with" defaultValue={withId ?? ""} className="mt-1 w-full rounded-lg border bg-background/50 px-3 py-2 text-sm text-foreground">
            <option value="">None</option>{cohort.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </select>
        </label>
        <button className="bg-brand-gradient self-end rounded-lg px-4 py-2 text-sm font-medium text-white">Compare</button>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:col-span-5">Try:
          {EXAMPLES.map((e) => <Link key={e.name} href={`/compare?lc=${e.lc}&cf=${e.cf}&gh=${e.gh}`} className="rounded-full border px-2.5 py-1 hover:text-foreground">{e.name}</Link>)}
        </div>
        {bad.length > 0 && <p className="text-xs text-destructive sm:col-span-5">Ignored invalid handle(s): letters, digits, _ . - only, up to 40 characters.</p>}
      </form>
      {!res ? <EmptyState icon={GitCompareArrows} title="Pick someone to compare with" hint="Enter any public handle or choose a classmate." /> : <Result {...res} />}
    </PageShell>
  );
}

function Result({ me, them, meName, themName }: { me: Plat; them: Plat; meName: string; themName: string }) {
  const ms = metrics(me, them), ca = topicCounts(me), cb = topicCounts(them);
  const radar = CANON_TOPICS.map((t) => ({ label: t.name, a: topicScore(ca[t.slug] ?? 0), b: topicScore(cb[t.slug] ?? 0) }));
  const wins = { a: ms.filter((m) => winner(m) === "a").length, b: ms.filter((m) => winner(m) === "b").length };
  const hist = (kind: "cf" | "lc") => {
    const pts = (p: Plat) => kind === "cf" ? (p.cf?.ratingHistory.map((h) => ({ ts: h.ts, r: h.newRating })) ?? []) : (p.lc?.contestHistory.map((h) => ({ ts: h.ts, r: Math.round(h.rating) })) ?? []);
    const a = pts(me), b = pts(them);
    const rows = new Map<number, { ts: number; a: number | null; b: number | null }>();
    a.forEach((x) => rows.set(x.ts, { ts: x.ts, a: x.r, b: null }));
    b.forEach((x) => rows.set(x.ts, { ...(rows.get(x.ts) ?? { ts: x.ts, a: null }), b: x.r }));
    return a.length + b.length ? [...rows.values()].sort((p, q) => p.ts - q.ts) : [];
  };
  const cfH = hist("cf"), lcH = hist("lc");
  const hasAny = ms.some((m) => m.a != null || m.b != null);
  if (!hasAny) return <EmptyState icon={GitCompareArrows} title="No data found" hint="Those handles returned nothing. Check the spelling." />;
  return (
    <BentoGrid>
      <BentoCard span={12}>
        <SectionHeader icon={Trophy} title="Verdict" description={`${meName} ${wins.a} - ${wins.b} ${themName} on metrics with data on both sides`} />
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{verdict(me, them, themName).map((v) => <li key={v}>{v}</li>)}</ul>
      </BentoCard>
      <BentoCard span={6}>
        <SectionHeader title="Side by side" />
        <table className="mt-3 w-full text-sm">
          <thead><tr className="text-xs text-muted-foreground"><th className="text-left font-normal">Metric</th><th className="text-right font-normal">{meName}</th><th className="text-right font-normal">{themName}</th></tr></thead>
          <tbody>{ms.map((m) => { const w = winner(m); return (
            <tr key={m.key} className="border-t border-white/5">
              <td className="py-1.5 text-muted-foreground">{m.label}</td>
              <td className={`text-right tabular-nums ${w === "a" ? "font-semibold text-success" : ""}`}>{fmt(m.a)}</td>
              <td className={`text-right tabular-nums ${w === "b" ? "font-semibold text-success" : ""}`}>{fmt(m.b)}</td>
            </tr>); })}</tbody>
        </table>
      </BentoCard>
      <BentoCard span={6}>
        <SectionHeader title="Topic coverage" description="LeetCode + Codeforces tags only (CF counts half)" />
        <TopicRadar data={radar} a={meName} b={themName} />
      </BentoCard>
      {cfH.length > 0 && <BentoCard span={6}><SectionHeader title="Codeforces rating history" /><RatingOverlay data={cfH} a={meName} b={themName} /></BentoCard>}
      {lcH.length > 0 && <BentoCard span={6}><SectionHeader title="LeetCode contest rating history" /><RatingOverlay data={lcH} a={meName} b={themName} /></BentoCard>}
    </BentoGrid>
  );
}
