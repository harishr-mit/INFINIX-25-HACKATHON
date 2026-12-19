"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createAdmin, createClient } from "@/lib/supabase/server";
import { RUBRIC, TYPES, slotsFromForm } from "@/lib/interviews";
import { fmtDateTime, parseIST } from "@/lib/format";

async function me() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) throw new Error("unauthorized");
  return { sb, user };
}
// Notifications for another user can't go through RLS (own rows only), so they use the service role.
const notify = (userId: string, title: string, body: string, link: string) =>
  createAdmin().from("notifications").insert({ user_id: userId, title, body, link });
const nameOf = async (id: string) => (await createAdmin().from("profiles").select("full_name").eq("id", id).single()).data?.full_name ?? "Someone";
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const done = (id?: number | string) => { revalidatePath("/", "layout"); redirect(id ? `/interviews/${id}` : "/interviews"); };

export async function requestInterview(fd: FormData) {
  const { sb, user } = await me();
  const type = str(fd, "type");
  if (!(type in TYPES)) return;
  const topics = str(fd, "topics").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 8);
  const slots = slotsFromForm(fd);
  if (!slots.length) return; // the student must offer at least one future time
  await sb.from("interview_requests").insert({ student_id: user.id, type, topics, preferred_slots: slots.join(",") });
  done();
}

export async function updateRequest(fd: FormData) {
  const { sb, user } = await me();
  const id = Number(fd.get("id")), type = str(fd, "type");
  if (!(type in TYPES)) return;
  const topics = str(fd, "topics").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 8);
  // only while still open: once an interviewer accepted, the type/topics they agreed to must not change under them
  const slots = slotsFromForm(fd);
  if (!slots.length) return;
  await sb.from("interview_requests").update({ type, topics, preferred_slots: slots.join(",") }).eq("id", id).eq("student_id", user.id).eq("status", "open");
  done(id);
}

export async function applyInterviewer() {
  const { user } = await me();
  // only none -> pending; a revoked interviewer must not be able to re-apply
  await createAdmin().from("profiles").update({ interviewer_status: "pending" }).eq("id", user.id).eq("interviewer_status", "none");
  done();
}

export async function acceptRequest(fd: FormData) {
  const { sb, user } = await me();
  // the interviewer picks one of the student's slots, or proposes another time
  const id = Number(fd.get("id")), link = str(fd, "meet_link"), when = parseIST(str(fd, "other_time") || str(fd, "scheduled_at"));
  if (!/^https?:\/\//i.test(link) || isNaN(when.getTime())) return;
  const { data } = await sb.from("interview_requests")
    .update({ interviewer_id: user.id, status: "scheduled", scheduled_at: when.toISOString(), meet_link: link })
    .eq("id", id).eq("status", "open").neq("student_id", user.id).select("student_id, type");
  if (data?.[0]) await notify(data[0].student_id, "Interview scheduled", `${await nameOf(user.id)} will take your ${TYPES[data[0].type]} mock interview on ${fmtDateTime(when)}.`, `/interviews/${id}`);
  done(id);
}

export async function submitScore(fd: FormData) {
  const { sb, user } = await me();
  const id = Number(fd.get("id"));
  const { data: req } = await sb.from("interview_requests").select("student_id, status").eq("id", id).eq("interviewer_id", user.id).single();
  if (!req || req.status !== "scheduled") return;
  const rubric: Record<string, number> = {};
  for (const [k] of RUBRIC) {
    const v = Number(fd.get(k));
    if (!Number.isInteger(v) || v < 1 || v > 5) return;
    rubric[k] = v;
  }
  const questions = [...fd.getAll("tq").map(String), ...str(fd, "extra").split("\n").map((s) => s.trim())].filter(Boolean).slice(0, 30);
  const { error } = await sb.from("interview_scores").upsert({ request_id: id, rubric, questions, notes: str(fd, "notes").slice(0, 2000) });
  if (error) return;
  await sb.from("interview_requests").update({ status: "completed" }).eq("id", id).eq("interviewer_id", user.id);
  await notify(req.student_id, "Interview scored", "Your mock interview feedback is ready. You can now rate your interviewer.", `/interviews/${id}`);
  done(id);
}

export async function rateInterviewer(fd: FormData) {
  const { user } = await me();
  const id = Number(fd.get("id")), rating = Number(fd.get("rating"));
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return;
  const admin = createAdmin();
  const { data: req } = await admin.from("interview_requests").select("student_id, interviewer_id, status").eq("id", id).single();
  if (!req || req.student_id !== user.id || req.status !== "completed") return;
  await admin.from("interview_scores").update({ student_rating: rating }).eq("request_id", id);
  if (req.interviewer_id) await notify(req.interviewer_id, "You were rated", `${await nameOf(user.id)} rated your interview ${rating}/5.`, `/interviews/${id}`);
  done(id);
}

export async function cancelRequest(fd: FormData) {
  const { sb, user } = await me();
  const id = Number(fd.get("id"));
  const { data } = await sb.from("interview_requests").update({ status: "cancelled" }).eq("id", id).eq("student_id", user.id).in("status", ["open", "scheduled"]).select("interviewer_id");
  if (data?.[0]?.interviewer_id) await notify(data[0].interviewer_id, "Interview cancelled", `${await nameOf(user.id)} cancelled the interview.`, `/interviews/${id}`);
  done(id);
}
