import Link from "next/link";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { fmtDate } from "@/lib/format";
import { EmptyState, PageShell } from "@/components/kit";
import { Bell } from "lucide-react";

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
  // group by local day: Today / Yesterday / date
  const dayLabel = (iso: string) => {
    const d = new Date(iso), t = new Date(); t.setHours(0, 0, 0, 0);
    const diff = Math.round((t.getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
    return diff <= 0 ? "Today" : diff === 1 ? "Yesterday" : fmtDate(d);
  };
  const groups: { label: string; items: NonNullable<typeof data> }[] = [];
  for (const n of data ?? []) {
    const label = dayLabel(n.created_at);
    (groups.at(-1)?.label === label ? groups.at(-1)! : groups[groups.push({ label, items: [] }) - 1]).items.push(n);
  }
  const time = (iso: string) => { const d = new Date(iso), h = d.getHours(); return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };
  const unread = data?.filter((n) => !n.read).length ?? 0;
  return (
    <PageShell title="Notifications" subtitle={unread ? `${unread} unread` : "You are all caught up"}
      actions={<form action={markAllRead}><Button type="submit" variant="outline" size="sm" disabled={!unread}>Mark all read</Button></form>}>
      {groups.map((g) => (
        <section key={g.label} className="space-y-2">
          <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{g.label}</h2>
          <ul className="space-y-2">
            {g.items.map((n) => (
              <li key={n.id} className={`glass flex flex-wrap items-center justify-between gap-3 p-4 text-sm ${n.read ? "opacity-70" : ""}`}>
                <div className="flex min-w-0 items-start gap-3">
                  <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? "bg-white/20" : "bg-primary shadow-[0_0_8px_var(--primary)]"}`} aria-label={n.read ? "Read" : "Unread"} />
                  <div className="min-w-0"><div className="font-medium">{n.title}</div>{n.body && <div className="text-muted-foreground">{n.body}</div>}<div className="mt-0.5 text-xs text-muted-foreground">{time(n.created_at)}</div></div>
                </div>
                {n.link && <Link href={n.link} className="bg-brand-gradient inline-flex h-8 shrink-0 items-center rounded-lg px-3 text-xs font-medium">Open</Link>}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!data?.length && <EmptyState icon={Bell} title="Nothing here yet" hint="Request a mock interview and updates will appear here." />}
    </PageShell>
  );
}
