import { SubmitBtn } from "@/components/submit-btn";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EditBox } from "@/components/edit-box";
import { ConfirmForm } from "@/components/confirm-form";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { PageShell } from "@/components/kit";
import { CATEGORIES, MODES, SCALE, TEXT_FIELDS } from "@/lib/experiences";
import { deleteExperience, generateLink, revokeLink, updateExperience } from "../actions";
import { ExperienceFields } from "../shared";
import { CopyLink, Notes } from "./client";

export default async function Experience({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  if (!/^\d+$/.test(raw)) notFound();
  const id = Number(raw);
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data: e } = await sb.from("interview_experiences").select("*").eq("id", id).eq("user_id", user!.id).maybeSingle(); // owner only
  if (!e) notFound();
  const [{ data: links }, { data: feedback }, { data: note }] = await Promise.all([
    sb.from("experience_links").select("id, token, status, created_at").eq("experience_id", id).order("id"),
    sb.from("experience_feedback").select("*").eq("experience_id", id).order("submitted_at", { ascending: false }),
    sb.from("experience_notes").select("body").eq("experience_id", id).maybeSingle(),
  ]);
  const active = links?.find((l) => l.status === "active");
  const hidden = <input type="hidden" name="id" value={id} />;
  const statusBadge = feedback?.length ? <Badge variant="outline" className="text-success">Feedback received</Badge>
    : active ? <Badge variant="outline" className="text-warning">Waiting for feedback</Badge> : <Badge variant="outline">No active link</Badge>;

  return (
    <PageShell>
      <div className="space-y-1">
        <Link href="/interviews/experiences" className="text-sm text-muted-foreground hover:underline">← Interview log</Link>
        <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold">{e.company}: {e.role}</h1>{statusBadge}</div>
        <p className="text-sm text-muted-foreground">{fmtDate(e.interview_date)} · {e.type} · {e.round} · {MODES[e.mode]}</p>
        {e.details && <p className="pt-1 text-sm">{e.details}</p>}
      </div>

      <EditBox label="Edit interview"><form action={updateExperience} className="glass grid gap-3 p-5 sm:grid-cols-2">{hidden}<ExperienceFields e={e} /><Button type="submit" className="sm:col-span-2">Save changes</Button></form></EditBox>

      <section className="glass space-y-3 p-5">
        <h2 className="text-lg font-semibold">Interviewer feedback link</h2>
        <p className="text-sm text-muted-foreground">Share this link <b className="text-foreground">only with your interviewer</b>. Anyone with this link can submit feedback, once, without an account.</p>
        {active ? (
          <>
            <CopyLink token={active.token} />
            <div className="flex flex-wrap gap-2">
              <ConfirmForm action={generateLink} message="Regenerate? The current link will stop working.">{hidden}<Button type="submit" variant="outline" size="sm">Regenerate link</Button></ConfirmForm>
              <ConfirmForm action={revokeLink} message="Revoke the link? Nobody will be able to use it.">{hidden}<Button type="submit" variant="outline" size="sm">Revoke link</Button></ConfirmForm>
            </div>
          </>
        ) : (
          <form action={generateLink}>{hidden}<Button type="submit">Generate feedback link</Button>
            {links?.length ? <span className="ml-3 text-sm text-muted-foreground">{links.at(-1)!.status === "used" ? "The last link was used." : "The last link was revoked."}</span> : null}</form>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Feedback received</h2>
        {feedback?.map((f) => {
          const r = f.ratings as Record<string, number>;
          const avg = (Object.values(r).reduce((a, b) => a + b, 0) / Math.max(Object.keys(r).length, 1)).toFixed(1);
          return (
            <div key={f.id} className="glass space-y-3 p-5">
              <div className="flex items-baseline justify-between"><span className="text-3xl font-semibold">{avg}<span className="text-base font-normal text-muted-foreground">/5</span></span><span className="text-xs text-muted-foreground">{fmtDateTime(f.submitted_at)}</span></div>
              <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
                {CATEGORIES.map(([k, label]) => (
                  <div key={k} className="text-sm"><div className="flex justify-between"><span>{label}</span><span className="text-muted-foreground" title={SCALE[(r[k] ?? 1) - 1]}>{r[k]}/5</span></div>
                    <div className="mt-1 h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-gradient" style={{ width: `${((r[k] ?? 0) / 5) * 100}%` }} /></div></div>
                ))}
              </div>
              {TEXT_FIELDS.map(([k, label]) => f[k] ? <div key={k} className="text-sm"><div className="text-muted-foreground">{label}</div><p>{f[k]}</p></div> : null)}
            </div>
          );
        })}
        {!feedback?.length && <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{active ? "Waiting for your interviewer to submit feedback." : "Generate a link and send it to your interviewer to collect feedback."}</p>}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">My private notes</h2>
        <Notes id={id} initial={note?.body ?? ""} />
      </section>

      <section className="space-y-2 rounded-xl border border-destructive/30 p-5">
        <h2 className="text-sm font-semibold text-destructive">Danger zone</h2>
        <p className="text-sm text-muted-foreground">Deleting removes this interview, its feedback and your notes.</p>
        <ConfirmForm action={deleteExperience} message="Delete this interview, its feedback and your notes? This cannot be undone.">{hidden}<SubmitBtn className="rounded-md border border-destructive/50 px-3 py-1.5 text-sm font-medium text-destructive hover:bg-destructive/10">Delete interview</SubmitBtn></ConfirmForm>
      </section>
    </PageShell>
  );
}
