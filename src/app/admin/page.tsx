import { createAdmin, createClient } from "@/lib/supabase/server";
import { forUser, loadRaw } from "@/lib/analytics/load";
import { activeWithin } from "@/lib/analytics/streak";
import { BentoCard, BentoGrid, PageShell, SectionHeader, StatCard } from "@/components/kit";
import { Columns, Trend } from "@/components/charts";
import { Activity, Gauge, Users } from "lucide-react";
import { dayKey, lastDays } from "@/lib/analytics/streak";
import { Button } from "@/components/ui/button";
import { approveInterviewer, rejectInterviewer, revokeInterviewer } from "./actions";

const sel = "h-9 rounded-md border bg-background px-2 text-sm";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// readiness 0-100 -> accent-ramp cell colour (low = faint, high = cyan-violet)
const heat = (v: number) => `oklch(0.66 0.2 285 / ${0.08 + (v / 100) * 0.8})`;

export default async function Admin({ searchParams }: { searchParams: Promise<{ branch?: string; year?: string }> }) {
  const { branch = "", year = "" } = await searchParams;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data: me } = await sb.from("profiles").select("role").eq("id", user!.id).single();
  if (me?.role !== "admin") return <PageShell title="Admin"><p className="text-sm text-muted-foreground">Admins only.</p></PageShell>;

  const admin = createAdmin();
  const [raw, { data: people }] = await Promise.all([loadRaw(admin), admin.from("profiles").select("id, full_name, role, interviewer_status, college, branch").in("interviewer_status", ["pending", "approved", "revoked"])]);
  const all = raw.profiles;
  const branches = [...new Set(all.map((p) => p.branch).filter(Boolean))] as string[];
  const years = [...new Set(all.map((p) => p.year).filter(Boolean))].sort() as number[];
  const cohort = all.filter((p) => (!branch || p.branch === branch) && (!year || String(p.year) === year));
  const rows = cohort.map((p) => ({ p, d: forUser(raw, p.id) })).sort((a, b) => b.d.metrics.readiness - a.d.metrics.readiness);
  const active = rows.filter((r) => activeWithin(r.d.dates, 7)).length;
  const avg = rows.length ? Math.round(rows.reduce((s, r) => s + r.d.metrics.readiness, 0) / rows.length) : 0;
  // cohort-wide weak areas: mean topic readiness across the filtered students
  const weak = raw.topics.map((t) => ({ name: t.name, r: rows.length ? Math.round(rows.reduce((s, r) => s + (r.d.readiness.topics.find((x) => x.id === t.id)?.readiness ?? 0), 0) / rows.length) : 0 })).sort((a, b) => a.r - b.r).slice(0, 3);

  // cohort analytics
  const buckets = ["0-19", "20-39", "40-59", "60-79", "80-100"].map((b, i) => ({ range: b, Students: rows.filter((r) => Math.min(4, Math.floor(r.d.metrics.readiness / 20)) === i).length }));
  const days = lastDays(28);
  const perDay = new Map<string, number>();
  rows.forEach((r) => r.d.dates.forEach((t) => { const k = dayKey(t); perDay.set(k, (perDay.get(k) ?? 0) + 1); }));
  const activity = days.map((k) => ({ day: `${+k.slice(8)} ${MON[+k.slice(5, 7) - 1]}`, actions: perDay.get(k) ?? 0 }));
  const actMax = Math.max(5, ...activity.map((a) => a.actions));
  const cols = rows.slice(0, 12); // heatmap columns: the top students by readiness
  const topicRows = raw.topics.map((t) => ({ t, vals: cols.map((c) => c.d.readiness.topics.find((x) => x.id === t.id)?.readiness ?? 0), avg: rows.length ? Math.round(rows.reduce((s, r) => s + (r.d.readiness.topics.find((x) => x.id === t.id)?.readiness ?? 0), 0) / rows.length) : 0 })).sort((a, b) => a.avg - b.avg);

  const pending = people?.filter((x) => x.interviewer_status === "pending") ?? [];
  const approved = people?.filter((x) => x.interviewer_status === "approved") ?? [];
  const revoked = people?.filter((x) => x.interviewer_status === "revoked") ?? [];
  const act = (action: (fd: FormData) => Promise<void>, id: string, label: string, variant: "default" | "outline" = "outline") => (
    <form action={action}><input type="hidden" name="id" value={id} /><Button size="sm" variant={variant} type="submit">{label}</Button></form>
  );

  return (
    <PageShell title="Admin" subtitle="Cohort analytics and interviewer applications.">
      <section className="space-y-4">
        <SectionHeader title="Cohort" />
        <form className="flex flex-wrap items-center gap-2 text-sm">
          <select name="branch" defaultValue={branch} className={sel}><option value="">All branches</option>{branches.map((b) => <option key={b}>{b}</option>)}</select>
          <select name="year" defaultValue={year} className={sel}><option value="">All years</option>{years.map((y) => <option key={y} value={y}>Year {y}</option>)}</select>
          <Button type="submit" size="sm">Filter</Button>
        </form>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Students" value={rows.length} icon={Users} />
          <StatCard label="Average readiness" value={avg} suffix="%" icon={Gauge} />
          <StatCard label="Active in last 7 days" value={`${active}/${rows.length}`} icon={Activity} hint={rows.length ? `${Math.round((active / rows.length) * 100)}% of the cohort` : undefined} />
        </div>
        <BentoGrid>
          <BentoCard span={5} title="Readiness distribution" className="!p-4"><Columns data={buckets} xKey="range" series={[{ key: "Students", name: "Students" }]} /></BentoCard>
          <BentoCard span={7} title="Cohort activity, last 28 days"><Trend data={activity} yKey="actions" name="Practice actions" domain={[0, actMax]} color="var(--chart-2)" /></BentoCard>
          <BentoCard span={12} title="Topic weakness heatmap" action={<span className="text-xs text-muted-foreground">Weakest first. Weakest: {weak.map((w) => `${w.name} (${w.r}%)`).join(", ") || "none"}</span>}>
            {rows.length ? (
              <div className="overflow-x-auto">
                <table className="w-full border-separate border-spacing-1 text-xs">
                  <thead><tr><th className="p-1 text-left font-medium text-muted-foreground">Topic</th><th className="p-1 font-medium text-muted-foreground">Cohort</th>{cols.map(({ p }) => <th key={p.id} className="max-w-20 truncate p-1 font-medium text-muted-foreground" title={p.full_name ?? ""}>{(p.full_name ?? "?").split(" ")[0]}</th>)}</tr></thead>
                  <tbody>{topicRows.map(({ t, vals, avg: a }) => (
                    <tr key={t.id}><td className="whitespace-nowrap p-1 pr-3">{t.name}</td>
                      <td className="rounded-md p-1 text-center font-semibold tabular-nums" style={{ background: heat(a) }}>{a}</td>
                      {vals.map((v, i) => <td key={i} className="rounded-md p-1 text-center tabular-nums" style={{ background: heat(v) }} title={`${cols[i].p.full_name ?? "?"}: ${v}%`}>{v}</td>)}</tr>))}</tbody>
                </table>
              </div>
            ) : <p className="text-sm text-muted-foreground">No students match.</p>}
          </BentoCard>
        </BentoGrid>
        <div className="glass overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b text-left text-xs text-muted-foreground">{["Student", "College", "Branch", "Year", "Readiness", "Solved", "Quiz %", "Interviews", "Streak"].map((h) => <th key={h} className="p-2 font-medium">{h}</th>)}</tr></thead>
            <tbody>{rows.map(({ p, d }) => (
              <tr key={p.id} className="border-b last:border-0">
                <td className="p-2 font-medium">{p.full_name}</td><td className="p-2">{p.college ?? "—"}</td><td className="p-2">{p.branch ?? "—"}</td><td className="p-2">{p.year ?? "—"}</td>
                <td className="p-2">{d.metrics.readiness}%</td><td className="p-2">{d.metrics.solved}</td><td className="p-2">{d.metrics.quizAccuracy}%</td><td className="p-2">{d.metrics.interviews}</td><td className="p-2">{d.metrics.streak} d</td>
              </tr>))}
              {!rows.length && <tr><td className="p-3 text-muted-foreground" colSpan={9}>No students match.</td></tr>}</tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <SectionHeader title="Interviewer applications" />
        {pending.map((x) => <div key={x.id} className="flex items-center justify-between glass p-3 text-sm"><span><span className="font-medium">{x.full_name}</span> <span className="text-muted-foreground">· {[x.college, x.branch].filter(Boolean).join(", ") || "no profile details"} · pending</span></span><span className="flex gap-2">{act(approveInterviewer, x.id, "Approve", "default")}{act(rejectInterviewer, x.id, "Reject")}</span></div>)}
        {!pending.length && <p className="text-sm text-muted-foreground">No pending applications.</p>}
        <h3 className="pt-2 text-sm font-medium text-muted-foreground">Approved interviewers</h3>
        {approved.map((x) => <div key={x.id} className="flex items-center justify-between glass p-3 text-sm"><span>{x.full_name} <span className="text-muted-foreground">· {x.role}</span></span>{x.role !== "admin" && act(revokeInterviewer, x.id, "Revoke")}</div>)}
        {revoked.map((x) => <div key={x.id} className="flex items-center justify-between glass p-3 text-sm text-muted-foreground"><span>{x.full_name} · revoked</span>{act(approveInterviewer, x.id, "Re-approve")}</div>)}
      </section>
    </PageShell>
  );
}
