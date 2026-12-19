import { createClient } from "@/lib/supabase/server";
import { fmtDate } from "@/lib/format";
import { PasswordForm, SignOutEverywhere } from "./forms";
import Link from "next/link";
import { PageShell, PlatformBadge, type Platform } from "@/components/kit";

export default async function Settings() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const providers: string[] = user?.app_metadata?.providers ?? [];
  const { data: prof } = await sb.from("profiles").select("created_at").eq("id", user!.id).single();
  const handles = (user?.user_metadata ?? {}) as Record<string, string | undefined>;
  const hasPassword = providers.includes("email");
  return (
    <PageShell title="Settings" subtitle="Your account, connected accounts and security.">
      <div className="grid items-start gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <section className="space-y-2 glass p-5">
            <h2 className="font-medium">Account</h2>
            <dl className="grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
              <dt className="text-muted-foreground">Email</dt><dd>{user?.email}</dd>
              <dt className="text-muted-foreground">Sign-in method</dt><dd>{providers.map((p) => (p === "email" ? "Email & password" : p[0].toUpperCase() + p.slice(1))).join(", ") || "—"}</dd>
              <dt className="text-muted-foreground">Member since</dt><dd>{prof?.created_at ? fmtDate(prof.created_at) : user && fmtDate(user.created_at)}</dd>
            </dl>
            <p className="text-xs text-muted-foreground">Name, college and other details are on your Profile page.</p>
          </section>
          <section className="space-y-3 glass p-5">
            <h2 className="font-medium">Sessions</h2>
            <p className="text-sm text-muted-foreground">Signs you out on every device, including this one.</p>
            <SignOutEverywhere />
          </section>
        </div>
        <div className="space-y-4">
        <section className="glass space-y-3 p-5">
          <h2 className="font-medium">Connected accounts</h2>
          <p className="text-sm text-muted-foreground">Handles used to pull your LeetCode, Codeforces and GitHub stats.</p>
          <ul className="space-y-2">
            {(["leetcode", "codeforces", "github"] as Platform[]).map((pl) => (
              <li key={pl} className="flex items-center justify-between gap-2 text-sm"><PlatformBadge platform={pl} /><span className={handles[pl] ? "" : "text-muted-foreground"}>{handles[pl] || "Not connected"}</span></li>
            ))}
          </ul>
          <Link href="/onboarding" className="inline-flex h-8 items-center rounded-lg border px-3 text-sm hover:bg-white/5">Manage connected accounts</Link>
        </section>
        <section className="glass space-y-3 p-5">
          <h2 className="font-medium">Password</h2>
          {hasPassword ? <PasswordForm email={user!.email!} /> : <p className="text-sm text-muted-foreground">You sign in with Google, so there is no password to change here.</p>}
        </section>
        </div>
      </div>
    </PageShell>
  );
}
