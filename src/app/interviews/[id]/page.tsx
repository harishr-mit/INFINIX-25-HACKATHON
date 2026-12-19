import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdmin, createClient } from "@/lib/supabase/server";
import { RUBRIC, STATUS_LABEL, TYPES, parseSlots } from "@/lib/interviews";
import { SlotChips, SlotInputs } from "../slots";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EditBox } from "@/components/edit-box";
import { fmtDateTime } from "@/lib/format";
import { PageShell } from "@/components/kit";
import { acceptRequest, cancelRequest, rateInterviewer, submitScore, updateRequest } from "../actions";

export default async function InterviewPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data: r } = await sb.from("interview_requests").select("*").eq("id", id).single(); // RLS decides who can see it
  if (!r) notFound();
  const isStudent = r.student_id === user!.id, isInterviewer = r.interviewer_id === user!.id;
  const { data: me } = await sb.from("profiles").select("interviewer_status").eq("id", user!.id).single();
  const canAccept = r.status === "open" && !isStudent && me?.interviewer_status === "approved";

  const admin = createAdmin();
  const [{ data: student }, { data: interviewer }, { data: score }, { data: templates }] = await Promise.all([
    admin.from("profiles").select("full_name, college, branch, year, cgpa, target_roles").eq("id", r.student_id).single(),
    r.interviewer_id ? admin.from("profiles").select("full_name").eq("id", r.interviewer_id).single() : Promise.resolve({ data: null }),
    sb.from("interview_scores").select("*").eq("request_id", id).maybeSingle(),
    sb.from("question_templates").select("question").eq("type", r.type).order("id"),
  ]);
  const showCandidate = !isStudent; // interviewers/admins see the candidate's background
  const rubric = (score?.rubric ?? {}) as Record<string, number>;
  const avg = score ? (Object.values(rubric).reduce((a, b) => a + b, 0) / Math.max(Object.keys(rubric).length, 1)).toFixed(1) : null;
  const sel = "rounded-md border bg-background px-2 py-2 text-sm";
  const slots = parseSlots(r.preferred_slots);

  return (
    <PageShell>
      <Link href="/interviews" className="text-sm text-muted-foreground hover:underline">← Mock interviews</Link>
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">{TYPES[r.type]} interview</h1>
        <Badge variant="outline">{STATUS_LABEL[r.status]}</Badge>
      </div>
      <dl className="glass grid grid-cols-[8rem_1fr] gap-y-1.5 p-5 text-sm">
        <dt className="text-muted-foreground">Candidate</dt><dd>{student?.full_name}{showCandidate && student ? ` · ${[student.college, student.branch, student.year && `year ${student.year}`, student.cgpa && `CGPA ${student.cgpa}`].filter(Boolean).join(", ")}` : ""}</dd>
        {showCandidate && !!student?.target_roles?.length && <><dt className="text-muted-foreground">Targets</dt><dd>{student.target_roles.join(", ")}</dd></>}
        <dt className="text-muted-foreground">Topics</dt><dd>{r.topics?.join(", ") || "any"}</dd>
        <dt className="text-muted-foreground">Free slots</dt><dd><SlotChips value={r.preferred_slots} /></dd>
        <dt className="text-muted-foreground">Interviewer</dt><dd>{interviewer?.full_name ?? "not assigned yet"}</dd>
        {r.scheduled_at && <><dt className="text-muted-foreground">When</dt><dd>{fmtDateTime(r.scheduled_at)}</dd></>}
        {r.meet_link && <><dt className="text-muted-foreground">Meeting link</dt><dd><a href={r.meet_link} target="_blank" rel="noreferrer" className="underline">{r.meet_link}</a></dd></>}
      </dl>

      {canAccept && (
        <form action={acceptRequest} className="glass space-y-2 p-5">
          <h2 className="font-medium">Accept and schedule</h2>
          <input type="hidden" name="id" value={id} />
          {slots?.length ? (
            <fieldset className="space-y-1.5 text-sm">
              <legend className="mb-1 text-muted-foreground">Pick one of the student&apos;s slots</legend>
              {slots.map((s, i) => <label key={s} className="flex items-center gap-2"><input type="radio" name="scheduled_at" value={s} defaultChecked={i === 0} /> {fmtDateTime(s)}</label>)}
              <label className="grid gap-1 pt-1 text-xs text-muted-foreground">None work? Propose another time (overrides the pick)<Input type="datetime-local" name="other_time" /></label>
            </fieldset>
          ) : <Input type="datetime-local" name="scheduled_at" required />}
          <Input type="url" name="meet_link" placeholder="Meet / Zoom link (https://…)" required />
          <Button type="submit">Accept</Button>
        </form>
      )}

      {isInterviewer && r.status === "scheduled" && (
        <form action={submitScore} className="glass space-y-4 p-5">
          <h2 className="font-medium">Score the interview</h2>
          <input type="hidden" name="id" value={id} />
          {RUBRIC.map(([k, label]) => (
            <label key={k} className="flex items-center justify-between text-sm">{label}
              <select name={k} defaultValue="" required className={sel}><option value="" disabled>Pick 1-5</option>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select>
            </label>
          ))}
          <div className="space-y-1 text-sm">
            <div className="text-muted-foreground">Questions asked (template questions)</div>
            {templates?.map((t) => <label key={t.question} className="flex gap-2"><input type="checkbox" name="tq" value={t.question} /> {t.question}</label>)}
          </div>
          <textarea name="extra" rows={3} placeholder="Your own questions, one per line" className="w-full rounded-md border bg-background p-2 text-sm" />
          <textarea name="notes" rows={3} placeholder="Feedback notes for the candidate" className="w-full rounded-md border bg-background p-2 text-sm" />
          <Button type="submit">Submit score</Button>
        </form>
      )}

      {score && r.status === "completed" && (
        <div className="glass space-y-2 p-5 text-sm">
          <h2 className="font-medium">Result: {avg}/5</h2>
          {RUBRIC.map(([k, label]) => <div key={k} className="flex justify-between"><span>{label}</span><span>{rubric[k]}/5</span></div>)}
          {!!(score.questions as string[])?.length && <><div className="pt-2 text-muted-foreground">Questions asked</div><ul className="list-disc pl-5">{(score.questions as string[]).map((q) => <li key={q}>{q}</li>)}</ul></>}
          {score.notes && <p className="pt-2"><span className="text-muted-foreground">Feedback: </span>{score.notes}</p>}
          {score.student_rating && <p className="pt-2 text-muted-foreground">Candidate rated the interviewer {score.student_rating}/5.</p>}
        </div>
      )}

      {isStudent && r.status === "completed" && !score?.student_rating && (
        <form action={rateInterviewer} className="glass flex items-center gap-2 p-5 text-sm">
          <input type="hidden" name="id" value={id} />
          Rate your interviewer
          <select name="rating" defaultValue="5" className={sel}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select>
          <Button type="submit" size="sm">Send</Button>
        </form>
      )}

      {isStudent && r.status === "open" && (
        <EditBox>
          <form action={updateRequest} className="grid gap-2 sm:grid-cols-2"><input type="hidden" name="id" value={id} />
            <select name="type" defaultValue={r.type} className={sel}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <Input name="topics" defaultValue={r.topics?.join(", ") ?? ""} placeholder="Topics (comma separated)" />
            <SlotInputs defaults={parseSlots(r.preferred_slots) ?? []} />
            <Button type="submit" size="sm" className="sm:col-span-2">Save</Button>
          </form>
        </EditBox>
      )}

      {isStudent && ["open", "scheduled"].includes(r.status) && (
        <form action={cancelRequest} className="border-t pt-4"><input type="hidden" name="id" value={id} /><Button type="submit" variant="outline" size="sm" className="border-destructive/40 text-destructive hover:bg-destructive/10">Cancel request</Button></form>
      )}
    </PageShell>
  );
}
