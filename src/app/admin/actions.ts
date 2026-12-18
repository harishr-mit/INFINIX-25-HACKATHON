"use server";
import { revalidatePath } from "next/cache";
import { createAdmin, createClient } from "@/lib/supabase/server";

async function requireAdmin() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data: p } = user ? await sb.from("profiles").select("role").eq("id", user.id).single() : { data: null };
  if (p?.role !== "admin") throw new Error("admins only");
}

// Interviewer applications: none -> pending (student applies) -> approved | none (rejected); approved -> revoked; revoked -> approved.
async function setStatus(fd: FormData, from: string[], to: string, notice: string) {
  await requireAdmin();
  const id = String(fd.get("id"));
  const admin = createAdmin();
  const { data: p } = await admin.from("profiles").select("role, interviewer_status").eq("id", id).single();
  if (!p || p.role === "admin" || !from.includes(p.interviewer_status)) return;
  const role = to === "approved" && p.role === "student" ? "interviewer" : to === "revoked" && p.role === "interviewer" ? "student" : p.role;
  await admin.from("profiles").update({ interviewer_status: to, role }).eq("id", id);
  await admin.from("notifications").insert({ user_id: id, title: "Interviewer application", body: notice, link: "/interviews" });
  revalidatePath("/admin");
}
export const approveInterviewer = async (fd: FormData) => setStatus(fd, ["pending", "revoked"], "approved", "You are now an approved interviewer. Open requests are on the board.");
export const rejectInterviewer = async (fd: FormData) => setStatus(fd, ["pending"], "none", "Your interviewer application was not approved.");
export const revokeInterviewer = async (fd: FormData) => setStatus(fd, ["approved"], "revoked", "Your interviewer access was revoked.");
