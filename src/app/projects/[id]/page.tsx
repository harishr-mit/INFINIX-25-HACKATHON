import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { parseRepo } from "@/lib/github";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { EditBox } from "@/components/edit-box";
import { addMilestone, deleteMilestone, deleteProject, toggleMilestone, updateMilestone, updateProject } from "../actions";
import { Field, fmtDate, hidden, ProjectFields, StatusBadge } from "../shared";
import { StatusSelect } from "./status-select";

const TABS = [["overview", "Overview"], ["milestones", "Milestones"], ["code", "Code"]] as const;
const xBtn = "grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-red-400";

export default async function ProjectPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab: t } = await searchParams;
  const tab = TABS.some(([v]) => v === t) ? t! : "overview";
  if (!/^\d+$/.test(id)) notFound();
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data: p } = await sb.from("projects").select("*").eq("id", id).eq("user_id", user!.id).maybeSingle();
  if (!p) notFound();
  const { data: miles } = await sb.from("project_milestones").select("*").eq("project_id", p.id).order("id");
  const ms = miles ?? [];
  const dn = ms.filter((m) => m.done).length;
  const today = new Date().toISOString().slice(0, 10);
  const repo = parseRepo(p.github_url);
  const pct = ms.length ? (dn / ms.length) * 100 : 0;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="space-y-3">
        <Link href="/projects" className="inline-flex h-9 items-center text-sm text-muted-foreground hover:text-foreground hover:underline">← Projects</Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">{p.title}</h1><StatusBadge status={p.status} />
          {p.github_url && <a href={p.github_url} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center text-sm text-primary underline">GitHub ↗</a>}
        </div>
      </div>

      <nav aria-label="Project sections" className="flex gap-1 border-b">
        {TABS.map(([v, label]) => (
          <Link key={v} href={`/projects/${p.id}?tab=${v}`} aria-current={tab === v ? "page" : undefined}
            className={`-mb-px inline-flex h-10 items-center border-b-2 px-4 text-sm transition-colors hover:text-foreground ${tab === v ? "border-primary font-medium text-primary" : "border-transparent text-muted-foreground"}`}>{label}</Link>
        ))}
      </nav>

      {tab === "overview" && (
        <div className="space-y-6">
          <section className="space-y-3 rounded-lg border bg-card p-4">
            <p className={p.description ? "" : "text-muted-foreground"}>{p.description || "No description yet. Use Edit details below to add one."}</p>
            {!!p.tech_stack?.length && <div className="flex flex-wrap gap-1.5">{p.tech_stack.map((x: string) => <Badge key={x} variant="secondary" className="h-6 px-2.5 text-[0.8rem]">{x}</Badge>)}</div>}
            <div className="space-y-1 text-sm text-muted-foreground">
              {ms.length ? <><div>Milestones done: <b className="text-foreground">{dn}/{ms.length}</b> ({Math.round(pct)}%)</div><Progress value={pct} aria-label="Milestone progress" /></> : <div>No milestones yet. Add some on the Milestones tab.</div>}
            </div>
            <StatusSelect id={p.id} status={p.status} />
          </section>

          <details className="group rounded-lg border bg-card">
            <summary className="flex h-10 cursor-pointer items-center px-4 text-sm font-medium hover:text-primary">Edit details</summary>
            <form action={updateProject} className="grid gap-3 p-4 pt-0 sm:grid-cols-2">
              {hidden("id", p.id)}<ProjectFields p={p} />
              <div className="sm:col-span-2"><Button type="submit" className="h-9 px-4">Save changes</Button></div>
            </form>
          </details>

          <details className="rounded-lg border border-red-400/30 bg-card">
            <summary className="flex h-10 cursor-pointer items-center px-4 text-sm font-medium text-red-400">Delete project</summary>
            <form action={deleteProject} className="space-y-3 p-4 pt-0">
              {hidden("id", p.id)}
              <p className="text-sm text-muted-foreground">This permanently deletes &quot;{p.title}&quot; and all its milestones. This cannot be undone.</p>
              <Button type="submit" variant="destructive" className="h-9 px-4">Yes, delete</Button>
            </form>
          </details>
        </div>
      )}

      {tab === "milestones" && (
        <div className="space-y-4">
          {ms.length > 0 && <div className="space-y-1 text-sm text-muted-foreground"><div><b className="text-foreground">{dn}/{ms.length}</b> done. Click a milestone to tick it off.</div><Progress value={pct} aria-label="Milestone progress" /></div>}
          {!ms.length && <p className="rounded-lg border bg-card p-4 text-muted-foreground">No milestones yet. Break the project into small steps and add the first one below.</p>}
          <ul className="divide-y rounded-lg border bg-card">
            {ms.map((m) => {
              const overdue = !m.done && !!m.due && m.due < today;
              return (
                <li key={m.id} className="space-y-1 px-4 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <form action={toggleMilestone}>{hidden("id", m.id)}{hidden("done", String(m.done))}
                      <button className={`flex min-h-9 items-center gap-3 rounded-md text-left text-sm hover:text-primary ${m.done ? "text-muted-foreground line-through" : ""}`} aria-label={`${m.done ? "Mark not done" : "Mark done"}: ${m.title}`}>
                        <span className={`grid size-5 shrink-0 place-items-center rounded border ${m.done ? "border-green-500 bg-green-500 text-black" : "border-muted-foreground"}`}>{m.done ? "✓" : ""}</span>
                        <span>{m.title}</span>
                      </button>
                    </form>
                    <div className="flex shrink-0 items-center gap-2">
                      {m.due && <span className={`text-xs ${overdue ? "font-medium text-amber-400" : "text-muted-foreground"}`}>{overdue && "Overdue: "}Due {fmtDate(m.due)}</span>}
                      <form action={deleteMilestone}>{hidden("id", m.id)}<button className={xBtn} aria-label={`Delete milestone: ${m.title}`}>✕</button></form>
                    </div>
                  </div>
                  <EditBox>
                    <form action={updateMilestone} className="flex flex-wrap items-end gap-2">{hidden("id", m.id)}
                      <Field label="Milestone" name="title" required defaultValue={m.title} className="min-w-48 flex-1" />
                      <Field label="Due date" name="due" type="date" defaultValue={m.due ?? ""} className="w-44" />
                      <Button type="submit" className="h-9 px-4">Save</Button>
                    </form>
                  </EditBox>
                </li>
              );
            })}
          </ul>
          <form action={addMilestone} className="flex flex-wrap items-end gap-3 rounded-lg border border-dashed p-4">{hidden("project_id", p.id)}
            <Field label="Milestone" name="title" required className="min-w-48 flex-1" />
            <Field label="Due date (optional)" name="due" type="date" className="w-44" />
            <Button type="submit" className="h-9 px-4">Add milestone</Button>
          </form>
        </div>
      )}

      {tab === "code" && (
        <section className="space-y-4 rounded-lg border bg-card p-4">
          {repo ? (
            <>
              <p className="text-muted-foreground">Browse the files of <b className="text-foreground">{repo.owner}/{repo.repo}</b> right here, folders, source and repo details, without leaving the app.</p>
              <div className="flex flex-wrap gap-3">
                <Link href={`/projects/${p.id}/code`} className={`${buttonVariants()} h-10 px-5`}>Browse code</Link>
                <a href={`https://github.com/${repo.owner}/${repo.repo}`} target="_blank" rel="noreferrer" className={`${buttonVariants({ variant: "outline" })} h-10 px-5`}>Open on GitHub ↗</a>
              </div>
            </>
          ) : (
            <p className="text-muted-foreground">
              {p.github_url ? "The GitHub link on this project doesn't look like a repository URL (expected https://github.com/owner/repo)." : "This project has no GitHub link yet."}{" "}
              To browse its code here, add one: open the <Link href={`/projects/${p.id}?tab=overview`} className="text-primary underline">Overview tab</Link> and use <b className="text-foreground">Edit details</b>.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
