import Link from "next/link";
import { createAdmin, createClient } from "@/lib/supabase/server";
import { TYPES, STATUS_LABEL } from "@/lib/interviews";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { applyInterviewer, requestInterview } from "./actions";
import { fmtDateTime } from "@/lib/format";

type Req = { id: number; student_id: string; interviewer_id: string | null; type: string; topics: string[]; preferred_slots: string | null; status: string; scheduled_at: string | null; created_at: string };

export default async function Interviews() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data: p } = await sb.from("profiles").select("interviewer_status").eq("id", user!.id).single();
  const approved = p?.interviewer_status === "approved";
  const { data: all } = await sb.from("interview_requests").select("*").order("created_at", { ascending: false });
  const reqs = (all ?? []) as Req[];
  const mine = reqs.filter((r) => r.student_id === user!.id);
  const board = reqs.filter((r) => r.status === "open" && r.student_id !== user!.id);
  const taking = reqs.filter((r) => r.interviewer_id === user!.id);
  // names via the service role: students can't read other profiles under RLS; only full_name is exposed
  const ids = [...new Set(reqs.flatMap((r) => [r.student_id, r.interviewer_id]).filter(Boolean))] as string[];
  const { data: names } = await createAdmin().from("profiles").select("id, full_name").in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const nm = (id: string | null) => names?.find((n) => n.id === id)?.full_name ?? "—";

  const row = (r: Req, who: string, cta?: string) => (
    <Link key={r.id} href={`/interviews/${r.id}`} className="flex items-center justify-between gap-3 rounded-lg border p-3 hover:bg-muted/40">
      <div className="min-w-0">
        <div className="font-medium">{TYPES[r.type]} <span className="font-normal text-muted-foreground">· {who}</span></div>
        <div className="text-sm text-muted-foreground">{r.topics?.join(", ") || "any topics"}{r.scheduled_at ? ` · ${fmtDateTime(r.scheduled_at)}` : r.preferred_slots ? ` · prefers: ${r.preferred_slots}` : ""}</div>
      </div>
      {cta ? <span className="shrink-0 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground">{cta}</span> : <Badge variant="outline">{STATUS_LABEL[r.status]}</Badge>}
    </Link>
  );
  const sel = "rounded-md border bg-background px-2 py-2 text-sm";

  const requestForm = (
    <section className="space-y-3">
      <h2 className="text-lg font-medium">Request a practice interview</h2>
      <form action={requestInterview} className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">Interview type<select name="type" className={sel}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="grid gap-1 text-sm">Topics (comma separated)<Input name="topics" placeholder="e.g. Arrays, DBMS" /></label>
        <label className="grid gap-1 text-sm sm:col-span-2">When are you free?<Input name="slots" placeholder="e.g. weekdays after 6 pm" /></label>
        <div className="flex flex-wrap gap-2 sm:col-span-2"><Button type="submit" className="min-w-0 flex-1">Post request to the board</Button><Link href="/interviews/experiences" className={`${buttonVariants({ variant: "outline" })} flex-1`}>Mock Interview</Link></div>
      </form>
    </section>
  );
  const myRequests = (
    <section className="space-y-2">
      <h2 className="text-lg font-medium">My requests</h2>
      {mine.map((r) => row(r, r.interviewer_id ? `with ${nm(r.interviewer_id)}` : "waiting for an interviewer"))}
      {!mine.length && <p className="text-sm text-muted-foreground">No requests yet. Post one above and an interviewer will pick it up.</p>}
    </section>
  );

  return (
    <div className="max-w-6xl space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-semibold">Mock interviews</h1><p className="text-sm text-muted-foreground">{approved
        ? "You are an interviewer. Pick a student from the board, schedule a call, then score them on the rubric."
        : "Practise with a real person: post a request, an approved interviewer picks it up and schedules a call, then scores you on a rubric."}</p></div><Link href="/interviews/experiences" className={buttonVariants({ variant: "outline" })}>Mock Interview</Link></div>

      {approved ? (
        <>
          <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
            <section className="space-y-3 rounded-xl border border-primary/40 bg-primary/5 p-5 shadow-[0_0_2rem_-0.8rem] shadow-primary">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-semibold">Interview board</h2>
                <Badge className="px-2.5 text-sm">{board.length} open</Badge>
              </div>
              <p className="text-sm text-muted-foreground">Students waiting for an interviewer. Open a request to accept it and set the time.</p>
              <div className="space-y-2">
                {board.map((r) => row(r, `from ${nm(r.student_id)}`, "Review & accept →"))}
                {!board.length && <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">No open requests right now. New ones appear here as students post them.</p>}
              </div>
            </section>
            <section className="space-y-3 rounded-xl border p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-semibold">Interviews I take</h2>
                <Badge variant="outline" className="px-2.5 text-sm">{taking.length}</Badge>
              </div>
              <div className="space-y-2">
                {taking.map((r) => row(r, `candidate ${nm(r.student_id)}`))}
                {!taking.length && <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">You haven&apos;t accepted any yet. Choose one from the board.</p>}
              </div>
            </section>
          </div>
          <details className="rounded-lg border p-4">
            <summary className="cursor-pointer font-medium">My own practice interviews ({mine.length})</summary>
            <div className="mt-4 grid gap-8 lg:grid-cols-2">{requestForm}{myRequests}</div>
          </details>
        </>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
          <div className="space-y-8">{requestForm}{myRequests}</div>
          <section className="space-y-3 self-start rounded-xl border border-primary/40 bg-primary/5 p-5">
            <h2 className="text-xl font-semibold">Interviews I take</h2>
            <p className="text-sm text-muted-foreground">Final-year students and alumni can interview other students. Interviewers see the board of open requests, accept one, and score the candidate.</p>
            {p?.interviewer_status === "pending" ? <p className="rounded-lg border p-3 text-sm">Your application is with an admin. You will get access to the board once it is approved.</p>
              : p?.interviewer_status === "revoked" ? <p className="rounded-lg border p-3 text-sm text-muted-foreground">Your interviewer access was revoked. Contact an admin.</p>
              : <form action={applyInterviewer}><Button type="submit" className="w-full">Become an interviewer</Button></form>}
          </section>
        </div>
      )}
    </div>
  );
}
