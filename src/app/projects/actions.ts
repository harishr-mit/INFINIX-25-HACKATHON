"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function me() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) throw new Error("unauthorized");
  return { sb, user };
}
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const done = () => revalidatePath("/projects", "layout"); // list + detail + code routes
const httpOrNull = (u: string) => (/^https?:\/\//i.test(u) ? u : null);

export async function addProject(fd: FormData) {
  const { sb, user } = await me();
  const title = str(fd, "title");
  if (!title) return;
  await sb.from("projects").insert({
    user_id: user.id, title: title.slice(0, 120), description: str(fd, "description").slice(0, 1000),
    tech_stack: str(fd, "tech_stack").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 15),
    github_url: httpOrNull(str(fd, "github_url")), status: ["idea", "active", "completed"].includes(str(fd, "status")) ? str(fd, "status") : "active",
  });
  done();
}
export async function updateProject(fd: FormData) {
  const { sb } = await me();
  const title = str(fd, "title");
  if (!title) return;
  await sb.from("projects").update({
    title: title.slice(0, 120), description: str(fd, "description").slice(0, 1000),
    tech_stack: str(fd, "tech_stack").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 15), github_url: httpOrNull(str(fd, "github_url")),
  }).eq("id", Number(fd.get("id")));
  done();
}
export async function updateMilestone(fd: FormData) {
  const { sb } = await me();
  const title = str(fd, "title");
  if (title) await sb.from("project_milestones").update({ title: title.slice(0, 200), due: str(fd, "due") || null }).eq("id", Number(fd.get("id")));
  done();
}
export async function setStatus(fd: FormData) {
  const { sb } = await me();
  const status = str(fd, "status");
  if (["idea", "active", "completed"].includes(status)) await sb.from("projects").update({ status }).eq("id", Number(fd.get("id")));
  done();
}
export async function deleteProject(fd: FormData) {
  const { sb } = await me();
  await sb.from("projects").delete().eq("id", Number(fd.get("id")));
  done();
  redirect("/projects");
}
export async function addMilestone(fd: FormData) {
  const { sb } = await me();
  const title = str(fd, "title");
  if (title) await sb.from("project_milestones").insert({ project_id: Number(fd.get("project_id")), title: title.slice(0, 200), due: str(fd, "due") || null });
  done();
}
export async function toggleMilestone(fd: FormData) {
  const { sb } = await me();
  await sb.from("project_milestones").update({ done: fd.get("done") !== "true" }).eq("id", Number(fd.get("id")));
  done();
}
export async function deleteMilestone(fd: FormData) {
  const { sb } = await me();
  await sb.from("project_milestones").delete().eq("id", Number(fd.get("id")));
  done();
}
