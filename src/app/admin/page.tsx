import { createAdmin, createClient } from "@/lib/supabase/server";
import { forUser, loadRaw } from "@/lib/analytics/load";
import { activeWithin } from "@/lib/analytics/streak";
import { Tile } from "@/components/chart-card";
import { Button } from "@/components/ui/button";
import { approveInterviewer, rejectInterviewer, revokeInterviewer } from "./actions";

const sel = "rounded-md border bg-background px-2 py-2 text-sm";

export default async function Admin({ searchParams }: { searchParams: Promise<{ branch?: string; year?: string }> }) {
  const { branch = "", year = "" } = await searchParams;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data: me } = await sb.from("profiles").select("role").eq("id", user!.id).single();
  if (me?.role !== "admin") return <p className="text-sm text-muted-foreground">Admins only.</p>;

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

  const pending = people?.filter((x) => x.interviewer_status === "pending") ?? [];
  const approved = people?.filter((x) => x.interviewer_status === "approved") ?? [];
  const revoked = people?.filter((x) => x.interviewer_status === "revoked") ?? [];
  const act = (action: (fd: FormData) => Promise<void>, id: string, label: string, variant: "default" | "outline" = "outline") => (
    <form action={action}><input type="hidden" name="id" value={id} /><Button size="sm" variant={variant} type="submit">{label}</Button></form>
  );

  return (
    <div className="max-w-5xl space-y-8">
      <h1 className="text-2xl font-semibold">Admin</h1>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Cohort</h2>
        <form className="flex flex-wrap items-center gap-2 text-sm">
          <select name="branch" defaultValue={branch} className={sel}><option value="">All branches</option>{branches.map((b) => <option key={b}>{b}</option>)}</select>
          <select name="year" defaultValue={year} className={sel}><option value="">All years</option>{years.map((y) => <option key={y} value={y}>Year {y}</option>)}</select>
          <Button type="submit" size="sm">Filter</Button>
        </form>
        <div className="grid gap-3 sm:grid-cols-3">
          <Tile label="Students" value={rows.length} />
          <Tile label="Average readiness" value={`${avg}%`} />
          <Tile label="Active in last 7 days" value={`${active}/${rows.length}`} />
        </div>
        <p className="text-sm text-muted-foreground">Weakest topics across this cohort: {weak.map((w) => `${w.name} (${w.r}%)`).join(", ") || "—"}</p>
        <div className="overflow-x-auto rounded-lg border">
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
        <h2 className="text-lg font-medium">Interviewer applications</h2>
        {pending.map((x) => <div key={x.id} className="flex items-center justify-between rounded-lg border p-3 text-sm"><span><span className="font-medium">{x.full_name}</span> <span className="text-muted-foreground">· {[x.college, x.branch].filter(Boolean).join(", ") || "no profile details"} · pending</span></span><span className="flex gap-2">{act(approveInterviewer, x.id, "Approve", "default")}{act(rejectInterviewer, x.id, "Reject")}</span></div>)}
        {!pending.length && <p className="text-sm text-muted-foreground">No pending applications.</p>}
        <h3 className="pt-2 text-sm font-medium text-muted-foreground">Approved interviewers</h3>
        {approved.map((x) => <div key={x.id} className="flex items-center justify-between rounded-lg border p-3 text-sm"><span>{x.full_name} <span className="text-muted-foreground">· {x.role}</span></span>{x.role !== "admin" && act(revokeInterviewer, x.id, "Revoke")}</div>)}
        {revoked.map((x) => <div key={x.id} className="flex items-center justify-between rounded-lg border p-3 text-sm text-muted-foreground"><span>{x.full_name} · revoked</span>{act(approveInterviewer, x.id, "Re-approve")}</div>)}
      </section>
    </div>
  );
}
