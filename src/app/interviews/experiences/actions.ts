"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MODES, TYPES } from "@/lib/experiences";

const str = (fd: FormData, k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);
const refresh = (id?: number) => { revalidatePath("/interviews/experiences"); if (id) revalidatePath(`/interviews/experiences/${id}`); revalidatePath("/dashboard"); };

async function me() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  return { sb, user };
}
function fields(fd: FormData) {
  const company = str(fd, "company", 120), role = str(fd, "role", 120), round = str(fd, "round", 120), type = str(fd, "type", 40), mode = str(fd, "mode", 20);
  const date = str(fd, "interview_date", 10);
  if (!company || !role || !round || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !TYPES.includes(type) || !(mode in MODES)) return null;
  return { company, role, round, type, mode, interview_date: date, details: str(fd, "details", 2000) || null };
}

export async function createExperience(fd: FormData) {
  const { sb, user } = await me();
  const f = fields(fd);
  if (!user || !f) return;
  const { data } = await sb.from("interview_experiences").insert({ user_id: user.id, ...f }).select("id").single();
  refresh();
  if (data) redirect(`/interviews/experiences/${data.id}`);
}

export async function updateExperience(fd: FormData) {
  const { sb, user } = await me();
  const f = fields(fd), id = Number(fd.get("id"));
  if (!user || !f) return;
  await sb.from("interview_experiences").update(f).eq("id", id).eq("user_id", user.id);
  refresh(id);
}

export async function deleteExperience(fd: FormData) {
  const { sb, user } = await me();
  if (!user) return;
  await sb.from("interview_experiences").delete().eq("id", Number(fd.get("id"))).eq("user_id", user.id);
  refresh();
  redirect("/interviews/experiences");
}

/** Owner check on every link action: the experience must belong to the caller (RLS also enforces it). */
async function owned(sb: Awaited<ReturnType<typeof createClient>>, userId: string, id: number) {
  const { data } = await sb.from("interview_experiences").select("id").eq("id", id).eq("user_id", userId).maybeSingle();
  return !!data;
}

/** Generate a fresh link; any earlier unused link for this interview stops working (Regenerate = same action). */
export async function generateLink(fd: FormData) {
  const { sb, user } = await me();
  const id = Number(fd.get("id"));
  if (!user || !(await owned(sb, user.id, id))) return;
  await sb.from("experience_links").update({ status: "revoked" }).eq("experience_id", id).eq("status", "active");
  await sb.from("experience_links").insert({ experience_id: id, token: randomBytes(32).toString("base64url") });
  refresh(id);
}

export async function revokeLink(fd: FormData) {
  const { sb, user } = await me();
  const id = Number(fd.get("id"));
  if (!user || !(await owned(sb, user.id, id))) return;
  await sb.from("experience_links").update({ status: "revoked" }).eq("experience_id", id).eq("status", "active");
  refresh(id);
}

export async function saveNotes(id: number, body: string): Promise<{ ok: boolean; at?: string; error?: string }> {
  const { sb, user } = await me();
  if (!user || !(await owned(sb, user.id, id))) return { ok: false, error: "Not allowed." };
  if (body.length > 20000) return { ok: false, error: "Notes are limited to 20,000 characters." };
  const { error } = await sb.from("experience_notes").upsert({ experience_id: id, user_id: user.id, body, updated_at: new Date().toISOString() });
  return error ? { ok: false, error: "Could not save. Try again." } : { ok: true, at: new Date().toISOString() };
}
