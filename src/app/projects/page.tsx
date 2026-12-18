import { createClient } from "@/lib/supabase/server";
import { loadActivity } from "@/lib/analytics/load";
import { deriveSkills } from "@/lib/analytics/skills";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import Link from "next/link";
import { parseRepo } from "@/lib/github";
import { EditBox } from "@/components/edit-box";
import { addMilestone, addProject, deleteMilestone, deleteProject, setStatus, toggleMilestone, updateMilestone, updateProject } from "./actions";

const sel = "rounded-md border bg-background px-2 py-2 text-sm";
const LEVEL_STYLE = { Advanced: "text-green-400", Intermediate: "text-yellow-400", Beginner: "text-muted-foreground" } as const;
const hidden = (name: string, value: string | number) => <input type="hidden" name={name} value={value} />;

export default async function Projects() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: projects }, { data: miles }, a] = await Promise.all([
    sb.from("projects").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }),
    sb.from("project_milestones").select("*").order("id"),
    loadActivity(sb, user!.id),
  ]);
  const topicOf = new Map(a.problems.map((p) => [p.id, p.topic_id]));
  const skills = deriveSkills({
    accepted: a.submissions.filter((s) => s.status === "accepted").map((s) => ({ language: s.language, topic: a.topicName(topicOf.get(s.problem_id) ?? null) || null })),
    techStacks: (projects ?? []).map((p) => p.tech_stack ?? []),
  });
  const group = (kind: string, label: string) => {
    const list = skills.filter((s) => s.kind === kind);
    return list.length ? (
      <div><div className="mb-1 text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
        <div className="flex flex-wrap gap-2">{list.map((s) => <Badge key={s.name} variant="outline" className={LEVEL_STYLE[s.level]}>{s.name} · {s.level}</Badge>)}</div></div>
    ) : null;
  };

  return (
    <div className="max-w-3xl space-y-8">
      <h1 className="text-2xl font-semibold">Projects &amp; skills</h1>

      <section className="space-y-3 rounded-lg border p-4">
        <h2 className="font-medium">Skills <span className="text-sm font-normal text-muted-foreground">derived automatically from your accepted solutions and project tech stacks</span></h2>
        {group("language", "Languages")}{group("dsa", "DSA topics")}{group("project", "Project technologies")}
        {!skills.length && <p className="text-sm text-muted-foreground">Solve problems or add a project to see skills here.</p>}
      </section>

      <section className="space-y-4">
        {projects?.map((p) => {
          const ms = miles?.filter((m) => m.project_id === p.id) ?? [];
          const dn = ms.filter((m) => m.done).length;
          return (
            <div key={p.id} className="space-y-3 rounded-lg border p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-medium">{p.title} {p.github_url && <a href={p.github_url} target="_blank" rel="noreferrer" className="ml-2 text-sm font-normal underline">GitHub</a>}
                    {parseRepo(p.github_url) && <Link href={`/projects/${p.id}/code`} className="ml-2 text-sm font-normal underline">Browse code</Link>}</div>
                  {p.description && <p className="text-sm text-muted-foreground">{p.description}</p>}
                  <div className="mt-2 flex flex-wrap gap-1">{p.tech_stack?.map((t: string) => <Badge key={t} variant="secondary">{t}</Badge>)}</div>
                </div>
                <div className="flex items-center gap-2">
                  <form action={setStatus} className="flex gap-1">{hidden("id", p.id)}
                    <select name="status" defaultValue={p.status} className={sel}><option>idea</option><option>active</option><option>completed</option></select>
                    <Button size="sm" variant="outline" type="submit">Set</Button></form>
                  <form action={deleteProject}>{hidden("id", p.id)}<button className="text-xs text-muted-foreground hover:text-red-400" aria-label="delete project">✕</button></form>
                </div>
              </div>
              <EditBox>
                <form action={updateProject} className="grid gap-2 sm:grid-cols-2">{hidden("id", p.id)}
                  <Input name="title" defaultValue={p.title} required className="sm:col-span-2" />
                  <Input name="description" defaultValue={p.description ?? ""} placeholder="Short description" className="sm:col-span-2" />
                  <Input name="tech_stack" defaultValue={p.tech_stack?.join(", ") ?? ""} placeholder="Tech stack (comma separated)" />
                  <Input name="github_url" type="url" defaultValue={p.github_url ?? ""} placeholder="GitHub URL" />
                  <Button type="submit" size="sm" className="sm:col-span-2">Save</Button>
                </form>
              </EditBox>
              {ms.length > 0 && <Progress value={(dn / ms.length) * 100} />}
              <ul className="space-y-1">
                {ms.map((m) => (
                  <li key={m.id} className="text-sm"><div className="flex items-center justify-between">
                    <form action={toggleMilestone}>{hidden("id", m.id)}{hidden("done", String(m.done))}
                      <button className={`flex items-center gap-2 ${m.done ? "text-muted-foreground line-through" : ""}`}>
                        <span className={`grid size-4 place-items-center rounded border ${m.done ? "border-green-500 bg-green-500 text-black" : ""}`}>{m.done ? "✓" : ""}</span>{m.title}{m.due ? ` (due ${m.due})` : ""}</button></form>
                    <form action={deleteMilestone}>{hidden("id", m.id)}<button className="text-xs text-muted-foreground hover:text-red-400" aria-label="delete milestone">✕</button></form>
                  </div>
                    <EditBox>
                      <form action={updateMilestone} className="flex gap-2">{hidden("id", m.id)}
                        <Input name="title" defaultValue={m.title} required /><Input name="due" type="date" defaultValue={m.due ?? ""} className="w-40" /><Button type="submit" size="sm">Save</Button></form>
                    </EditBox>
                  </li>
                ))}
              </ul>
              <form action={addMilestone} className="flex gap-2">{hidden("project_id", p.id)}
                <Input name="title" placeholder="Add a milestone" required /><Input name="due" type="date" className="w-40" /><Button type="submit" size="sm" variant="outline">Add</Button></form>
            </div>
          );
        })}
        <form action={addProject} className="grid gap-2 rounded-lg border border-dashed p-4 sm:grid-cols-2">
          <h2 className="font-medium sm:col-span-2">Add a project</h2>
          <Input name="title" placeholder="Title" required className="sm:col-span-2" />
          <Input name="description" placeholder="Short description" className="sm:col-span-2" />
          <Input name="tech_stack" placeholder="Tech stack (comma separated)" />
          <Input name="github_url" type="url" placeholder="GitHub URL" />
          <select name="status" className={sel} defaultValue="active"><option>idea</option><option>active</option><option>completed</option></select>
          <Button type="submit">Add project</Button>
        </form>
      </section>
    </div>
  );
}
