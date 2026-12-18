import Link from "next/link";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { fmtDateTime } from "@/lib/format";

async function markAllRead() {
  "use server";
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return;
  await sb.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
  revalidatePath("/", "layout");
}

export default async function Notifications() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const { data } = await sb.from("notifications").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(50);
  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-semibold">Notifications</h1><p className="text-sm text-muted-foreground">Updates when an interviewer accepts, schedules or scores your mock interview.</p></div>
        <form action={markAllRead}><Button type="submit" variant="outline" size="sm" disabled={!data?.some((n) => !n.read)}>Mark all read</Button></form>
      </div>
      <ul className="divide-y rounded-lg border">
        {data?.map((n) => (
          <li key={n.id} className={`p-3 text-sm ${n.read ? "text-muted-foreground" : ""}`}>
            {n.link ? <Link href={n.link} className="font-medium hover:underline">{n.title}</Link> : <span className="font-medium">{n.title}</span>}
            <div>{n.body}</div>
            <div className="text-xs text-muted-foreground">{fmtDateTime(n.created_at)}</div>
          </li>
        ))}
        {!data?.length && <li className="p-6 text-center text-sm text-muted-foreground">You are all caught up. Request a mock interview and updates will appear here.</li>}
      </ul>
    </div>
  );
}
