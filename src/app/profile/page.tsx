import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SkillsPanel } from "@/app/projects/skills-panel";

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
  const f = (name: string, label: string, type = "text", value: unknown = p?.[name]) => (
    <label className="block space-y-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <Input name={name} type={type} step={name === "cgpa" ? "0.01" : undefined} defaultValue={(value as string) ?? ""} />
    </label>
  );
  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-2xl font-semibold">Profile</h1>
      <p className="text-sm text-muted-foreground">Signed in as {user!.email} · <span className="rounded-full bg-muted px-2 py-0.5 text-xs capitalize">{p?.role}</span>. Complete this once: interviewers and admins use it to understand your background.</p>
      <form action={save} className="space-y-3">
        {f("full_name", "Full name")}{f("college", "College")}{f("branch", "Branch")}
        {f("year", "Year", "number")}{f("cgpa", "CGPA", "number")}
        {f("target_roles", "Target roles (comma separated)", "text", p?.target_roles?.join(", "))}
        {f("target_companies", "Target companies (comma separated)", "text", p?.target_companies?.join(", "))}
        {f("resume_url", "Resume link", "url")}{f("github_url", "GitHub", "url")}{f("linkedin_url", "LinkedIn", "url")}
        <Button type="submit">Save</Button>
      </form>
      <SkillsPanel />
    </div>
  );
}
