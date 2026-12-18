import { createClient } from "@/lib/supabase/server";
import { PasswordForm, SignOutEverywhere } from "./forms";

export default async function Settings() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const providers: string[] = user?.app_metadata?.providers ?? [];
  const hasPassword = providers.includes("email");
  return (
    <div className="max-w-xl space-y-8">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <section className="space-y-2 rounded-lg border p-4">
        <h2 className="font-medium">Account</h2>
        <dl className="grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
          <dt className="text-muted-foreground">Email</dt><dd>{user?.email}</dd>
          <dt className="text-muted-foreground">Sign-in method</dt><dd>{providers.map((p) => (p === "email" ? "Email & password" : p[0].toUpperCase() + p.slice(1))).join(", ") || "—"}</dd>
          <dt className="text-muted-foreground">Member since</dt><dd>{user && new Date(user.created_at).toLocaleDateString()}</dd>
        </dl>
        <p className="text-xs text-muted-foreground">Name, college and other details are on your Profile page.</p>
      </section>

      <section className="space-y-3 rounded-lg border p-4">
        <h2 className="font-medium">Password</h2>
        {hasPassword ? <PasswordForm email={user!.email!} /> : <p className="text-sm text-muted-foreground">You sign in with Google, so there is no password to change here.</p>}
      </section>

      <section className="space-y-3 rounded-lg border p-4">
        <h2 className="font-medium">Sessions</h2>
        <p className="text-sm text-muted-foreground">Signs you out on every device, including this one.</p>
        <SignOutEverywhere />
      </section>
    </div>
  );
}
