import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SkillsPanel } from "@/app/projects/skills-panel";
import { ActivityHeatmap } from "@/components/activity-heatmap";

async function save(fd: FormData) {
  "use server";
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return;
  const list = (k: string) => String(fd.get(k) ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const num = (k: string) => (fd.get(k) ? Number(fd.get(k)) : null);
  await sb.from("profiles").update({
    full_name: fd.get("full_name"), college: fd.get("college"), branch: fd.get("branch"),
    year: num("year"), cgpa: num("cgpa"), target_roles: list("target_roles"), target_companies: list("target_companies"),
    resume_url: fd.get("resume_url"), github_url: fd.get("github_url"), linkedin_url: fd.get("linkedin_url"),
  }).eq("id", user.id);
  revalidatePath("/profile");
}

export default async function Profile() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data: p } = await sb.from("profiles").select("*").eq("id", user!.id).single();
  const f = (name: string, label: string, type = "text", value: unknown = p?.[name], span = false) => (
    <label className={`block space-y-1.5 text-sm ${span ? "sm:col-span-2" : ""}`}>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <Input name={name} type={type} step={name === "cgpa" ? "0.01" : undefined} defaultValue={(value as string) ?? ""} />
    </label>
  );
  const section = (title: string, desc: string, body: React.ReactNode) => (
    <section className="rounded-xl border bg-card p-5">
      <h2 className="font-medium">{title}</h2>
      <p className="mb-4 text-xs text-muted-foreground">{desc}</p>
      <div className="grid gap-4 sm:grid-cols-2">{body}</div>
    </section>
  );
  const keys = ["full_name", "college", "branch", "year", "cgpa", "target_roles", "target_companies", "resume_url", "github_url", "linkedin_url"];
  const filled = keys.filter((k) => (Array.isArray(p?.[k]) ? p![k].length : p?.[k])).length;
  const pct = Math.round((filled / keys.length) * 100);
  const initials = (p?.full_name || user!.email || "?").split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((w: string) => w[0].toUpperCase()).join("");
  const links = [["Resume", p?.resume_url], ["GitHub", p?.github_url], ["LinkedIn", p?.linkedin_url]].filter(([, u]) => u);
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center gap-5 rounded-xl border bg-card p-5">
        <div className="flex size-16 items-center justify-center rounded-full bg-primary/15 text-xl font-semibold text-primary">{initials}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2"><h1 className="truncate text-2xl font-semibold">{p?.full_name || "Your name"}</h1><span className="rounded-full bg-muted px-2 py-0.5 text-xs capitalize">{p?.role}</span></div>
          <p className="text-sm text-muted-foreground">{[p?.branch, p?.year && `Year ${p.year}`, p?.college].filter(Boolean).join(" · ") || "Add your education below"}</p>
          <p className="text-xs text-muted-foreground">{user!.email}</p>
          {links.length > 0 && <div className="mt-2 flex gap-3 text-xs">{links.map(([l, u]) => <a key={l} href={u} target="_blank" rel="noreferrer" className="text-primary hover:underline">{l} ↗</a>)}</div>}
        </div>
        <div className="w-44 space-y-1.5">
          <div className="flex justify-between text-xs"><span className="text-muted-foreground">Profile complete</span><span className="font-medium">{pct}%</span></div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${pct}%` }} /></div>
        </div>
      </div>
      <ActivityHeatmap />
      <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
        <form action={save} className="space-y-5">
          {section("Personal", "Interviewers and admins use this to understand your background.", <>{f("full_name", "Full name", "text", p?.full_name, true)}</>)}
          {section("Education", "Where you study.", <>{f("college", "College", "text", p?.college, true)}{f("branch", "Branch")}{f("year", "Year", "number")}{f("cgpa", "CGPA", "number")}</>)}
          {section("Career targets", "Comma separated.", <>{f("target_roles", "Target roles", "text", p?.target_roles?.join(", "), true)}{f("target_companies", "Target companies", "text", p?.target_companies?.join(", "), true)}</>)}
          {section("Links", "Public profiles recruiters can open.", <>{f("resume_url", "Resume link", "url", p?.resume_url, true)}{f("github_url", "GitHub", "url")}{f("linkedin_url", "LinkedIn", "url")}</>)}
          <Button type="submit">Save changes</Button>
        </form>
        <SkillsPanel />
      </div>
    </div>
  );
}
