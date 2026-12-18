import Link from "next/link";
import { createAdmin, createClient } from "@/lib/supabase/server";
import { TYPES, STATUS_LABEL } from "@/lib/interviews";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

  const row = (r: Req, who: string) => (
    <Link key={r.id} href={`/interviews/${r.id}`} className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/40">
      <div>
        <div className="font-medium">{TYPES[r.type]} <span className="font-normal text-muted-foreground">· {who}</span></div>
        <div className="text-sm text-muted-foreground">{r.topics?.join(", ") || "any topics"}{r.scheduled_at ? ` · ${fmtDateTime(r.scheduled_at)}` : r.preferred_slots ? ` · prefers: ${r.preferred_slots}` : ""}</div>
      </div>
      <Badge variant="outline">{STATUS_LABEL[r.status]}</Badge>
    </Link>
  );
  const sel = "rounded-md border bg-background px-2 py-2 text-sm";
  return (
    <div className="max-w-3xl space-y-8">
      <div><h1 className="text-2xl font-semibold">Mock interviews</h1><p className="text-sm text-muted-foreground">Practise with a real person: post a request, an approved interviewer picks it up and schedules a call, then scores you on a rubric.</p></div>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Request an interview</h2>
        <form action={requestInterview} className="grid gap-2 sm:grid-cols-2">
          <select name="type" className={sel}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <Input name="topics" placeholder="Topics (comma separated)" />
          <Input name="slots" placeholder="Preferred slots, e.g. weekdays after 6 pm" className="sm:col-span-2" />
          <Button type="submit" className="sm:col-span-2">Post request to the board</Button>
        </form>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-medium">My requests</h2>
        {mine.map((r) => row(r, r.interviewer_id ? `with ${nm(r.interviewer_id)}` : "waiting for an interviewer"))}
        {!mine.length && <p className="text-sm text-muted-foreground">No requests yet.</p>}
      </section>

      {approved ? (
        <>
          <section className="space-y-2">
            <h2 className="text-lg font-medium">Open board</h2>
            {board.map((r) => row(r, `from ${nm(r.student_id)}`))}
            {!board.length && <p className="text-sm text-muted-foreground">No open requests right now.</p>}
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-medium">Interviews I take</h2>
            {taking.map((r) => row(r, `candidate ${nm(r.student_id)}`))}
            {!taking.length && <p className="text-sm text-muted-foreground">You haven&apos;t accepted any yet.</p>}
          </section>
        </>
      ) : (
        <section className="space-y-2">
          <h2 className="text-lg font-medium">Become an interviewer</h2>
          {p?.interviewer_status === "pending" ? <p className="text-sm text-muted-foreground">Your application is pending admin approval.</p>
            : p?.interviewer_status === "revoked" ? <p className="text-sm text-muted-foreground">Your interviewer access was revoked.</p>
            : <form action={applyInterviewer}><Button type="submit" variant="outline">Apply to be an interviewer</Button></form>}
        </section>
      )}
    </div>
  );
}
