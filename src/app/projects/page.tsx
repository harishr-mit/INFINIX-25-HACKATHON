import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { BentoCard, BentoGrid, EmptyState, PageShell, PlatformBadge, Ring, StatCard } from "@/components/kit";
import { Columns, Donut, HBars } from "@/components/charts";
import { CheckCircle2, FolderGit2, ListChecks, Rocket } from "lucide-react";
import { addProject } from "./actions";
import { ProjectFields, StatusBadge } from "./shared";
import { fmtDate } from "@/lib/format";

const FILTERS = [["all", "All"], ["idea", "Idea"], ["active", "Active"], ["completed", "Completed"]] as const;

export default async function Projects({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "all" } = await searchParams;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: all }, { data: miles }] = await Promise.all([
    sb.from("projects").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }),
    sb.from("project_milestones").select("project_id, done, due"),
  ]);
  const projects = (all ?? []).filter((p) => status === "all" || p.status === status);
  const mine = new Set((all ?? []).map((p) => p.id));
  const allMs = (miles ?? []).filter((m) => mine.has(m.project_id));
  const msDone = allMs.filter((m) => m.done).length;
  const count = (st: string) => (all ?? []).filter((p) => p.status === st).length;
  const stackFreq = new Map<string, number>();
  (all ?? []).forEach((p) => (p.tech_stack ?? []).forEach((t: string) => { const k = t.trim(); if (k) stackFreq.set(k, (stackFreq.get(k) ?? 0) + 1); }));
  const topStack = [...stackFreq].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([tech, projectsUsing]) => ({ tech, projectsUsing }));
  // milestones have a due date but no completion timestamp, so the time view is "by due month"
  const byMonth = new Map<string, { m: string; Done: number; Open: number; k: string }>();
  allMs.filter((m) => m.due).forEach((m) => { const k = String(m.due).slice(0, 7); const e = byMonth.get(k) ?? { m: fmtDate(m.due).split(" ").slice(1).join(" "), Done: 0, Open: 0, k }; e[m.done ? "Done" : "Open"]++; byMonth.set(k, e); });
  const months = [...byMonth.values()].sort((a, b) => a.k.localeCompare(b.k));

  const form = (open: boolean) => (
    <details open={open} className="group glass">
      <summary className="bg-brand-gradient inline-flex h-9 cursor-pointer list-none items-center rounded-lg px-4 text-sm font-medium group-open:m-3 [&::-webkit-details-marker]:hidden">+ New project</summary>
      <form action={addProject} className="grid gap-3 p-4 pt-0 sm:grid-cols-2">
        <ProjectFields withStatus />
        <div className="flex items-end"><Button type="submit" className="h-9 px-4">Add project</Button></div>
      </form>
    </details>
  );

  return (
    <PageShell title="Projects" subtitle="Track what you are building. Open a project to see milestones and browse its code." actions={all?.length ? form(false) : undefined}>
      {!all?.length ? (
        <div className="space-y-4">
          <EmptyState icon={FolderGit2} title="No projects yet" hint="Add your first one. Even an idea counts: you can add milestones and a GitHub link later." />
          {form(true)}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Projects" value={all.length} icon={FolderGit2} />
            <StatCard label="Active" value={count("active")} icon={Rocket} hint={`${count("idea")} ideas`} />
            <StatCard label="Completed" value={count("completed")} icon={CheckCircle2} />
            <StatCard label="Milestones done" value={msDone} icon={ListChecks} hint={`of ${allMs.length} in total`} />
          </div>
          <BentoGrid>
            <BentoCard span={4} title="Projects by status"><Donut height={170} data={[{ name: "Idea", value: count("idea") }, { name: "Active", value: count("active") }, { name: "Completed", value: count("completed") }].filter((d) => d.value)} /></BentoCard>
            <BentoCard span={4} title="Tech stack frequency">{topStack.length ? <HBars data={topStack} xKey="tech" yKey="projectsUsing" name="Projects" max={Math.max(...topStack.map((t) => t.projectsUsing), 2)} labelWidth={80} /> : <p className="py-8 text-center text-sm text-muted-foreground">Add a tech stack to a project.</p>}</BentoCard>
            <BentoCard span={4} title="Milestones by due month">{months.length ? <Columns data={months} xKey="m" stacked series={[{ key: "Done", name: "Done", color: "var(--chart-3)" }, { key: "Open", name: "Open", color: "var(--chart-4)" }]} /> : <p className="py-8 text-center text-sm text-muted-foreground">Give milestones a due date to see them here.</p>}</BentoCard>
          </BentoGrid>

          <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
            {FILTERS.map(([v, label]) => (
              <Link key={v} href={v === "all" ? "/projects" : `/projects?status=${v}`} aria-current={status === v ? "page" : undefined}
                className={`inline-flex h-9 items-center rounded-full border px-4 text-sm transition-colors hover:bg-white/5 ${status === v ? "border-primary/60 bg-primary/15 font-medium text-primary" : "text-muted-foreground"}`}>{label}</Link>
            ))}
          </nav>
          {!projects.length && <p className="text-muted-foreground">No {status} projects. Pick another filter above.</p>}
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((p) => {
              const ms = (miles ?? []).filter((m) => m.project_id === p.id);
              const dn = ms.filter((m) => m.done).length;
              const pct = ms.length ? Math.round((dn / ms.length) * 100) : 0;
              return (
                <li key={p.id} className="glass lift relative flex flex-col gap-3 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1.5">
                      <Link href={`/projects/${p.id}`} className="block truncate text-lg font-semibold after:absolute after:inset-0 after:content-['']">{p.title}</Link>
                      <StatusBadge status={p.status} />
                    </div>
                    {ms.length ? <Ring value={pct} size={56} stroke={6} color={pct === 100 ? "success" : "brand"}><span className="text-xs font-semibold tabular-nums">{dn}/{ms.length}</span></Ring> : <span className="text-xs text-muted-foreground">No milestones</span>}
                  </div>
                  <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground">{p.description || "No description yet."}</p>
                  {!!p.tech_stack?.length && <div className="flex flex-wrap gap-1">{p.tech_stack.map((t: string) => <Badge key={t} variant="secondary" className="h-5">{t}</Badge>)}</div>}
                  {p.github_url && <a href={p.github_url} target="_blank" rel="noreferrer" className="relative z-10 mt-auto w-fit" aria-label="Open on GitHub"><PlatformBadge platform="github" /></a>}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </PageShell>
  );
}
