import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import Link from "next/link";
import { addProject } from "./actions";
import { ProjectFields, StatusBadge } from "./shared";

const FILTERS = [["all", "All"], ["idea", "Idea"], ["active", "Active"], ["completed", "Completed"]] as const;

export default async function Projects({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "all" } = await searchParams;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: all }, { data: miles }] = await Promise.all([
    sb.from("projects").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }),
    sb.from("project_milestones").select("project_id, done"),
  ]);
  const projects = (all ?? []).filter((p) => status === "all" || p.status === status);
  const form = (open: boolean) => (
    <details open={open} className="group rounded-lg border border-dashed bg-card/50">
      <summary className="inline-flex h-9 cursor-pointer list-none items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/80 group-open:mb-3 [&::-webkit-details-marker]:hidden">+ New project</summary>
      <form action={addProject} className="grid gap-3 p-4 pt-0 sm:grid-cols-2">
        <ProjectFields withStatus />
        <div className="flex items-end"><Button type="submit" className="h-9 px-4">Add project</Button></div>
      </form>
    </details>
  );

  return (
    <div className="max-w-4xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Projects</h1>
        <p className="text-muted-foreground">Track what you&apos;re building. Click a project to see milestones and browse its code.</p>
      </header>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {FILTERS.map(([v, label]) => (
          <Link key={v} href={v === "all" ? "/projects" : `/projects?status=${v}`} aria-current={status === v ? "page" : undefined}
            className={`inline-flex h-9 items-center rounded-full border px-4 text-sm transition-colors hover:bg-muted ${status === v ? "border-primary bg-primary/15 font-medium text-primary" : "text-muted-foreground"}`}>{label}</Link>
        ))}
      </nav>

      {!all?.length ? (
        <div className="space-y-3">
          <p className="rounded-lg border bg-card p-4 text-muted-foreground">No projects yet. Add your first one below. Even an idea counts, you can add milestones and a GitHub link later.</p>
          {form(true)}
        </div>
      ) : (
        <>
          {form(false)}
          {!projects.length && <p className="text-muted-foreground">No {status} projects. Pick another filter above.</p>}
          <ul className="divide-y rounded-lg border bg-card">
            {projects.map((p) => {
              const ms = miles?.filter((m) => m.project_id === p.id) ?? [];
              const dn = ms.filter((m) => m.done).length;
              return (
                <li key={p.id}>
                  <Link href={`/projects/${p.id}`} className="grid gap-2 p-4 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 sm:grid-cols-[1fr_9rem] sm:items-center sm:gap-6">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{p.title}</span><StatusBadge status={p.status} />
                        {p.github_url && <span className="text-xs text-muted-foreground">GitHub</span>}
                      </div>
                      {p.description && <p className="truncate text-sm text-muted-foreground">{p.description}</p>}
                      {!!p.tech_stack?.length && <div className="flex flex-wrap gap-1">{p.tech_stack.map((t: string) => <Badge key={t} variant="secondary" className="h-5">{t}</Badge>)}</div>}
                    </div>
                    <div className="space-y-1 text-xs text-muted-foreground">
                      {ms.length ? <><div>Milestones <b className="text-foreground">{dn}/{ms.length}</b></div><Progress value={(dn / ms.length) * 100} aria-label="Milestone progress" /></> : <div>No milestones yet</div>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
