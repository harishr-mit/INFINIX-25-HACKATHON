"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PasswordForm({ email }: { email: string }) {
  const [cur, setCur] = useState(""), [next, setNext] = useState(""), [again, setAgain] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (next !== again) return setMsg({ ok: false, text: "New passwords don't match." });
    setBusy(true);
    const sb = createClient();
    // re-check the current password first so a hijacked open session can't silently change it
    const check = await sb.auth.signInWithPassword({ email, password: cur });
    const { error } = check.error ? check : await sb.auth.updateUser({ password: next });
    setBusy(false);
    if (error) return setMsg({ ok: false, text: check.error ? "Current password is wrong." : error.message });
    setCur(""); setNext(""); setAgain("");
    setMsg({ ok: true, text: "Password updated." });
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block space-y-1 text-sm"><span className="text-sm font-medium">Current password</span><Input type="password" value={cur} onChange={(e) => setCur(e.target.value)} required autoComplete="current-password" /></label>
      <label className="block space-y-1 text-sm"><span className="text-sm font-medium">New password <span className="font-normal text-muted-foreground">(at least 6 characters)</span></span><Input type="password" value={next} onChange={(e) => setNext(e.target.value)} minLength={6} required autoComplete="new-password" /></label>
      <label className="block space-y-1 text-sm"><span className="text-sm font-medium">Repeat new password</span><Input type="password" value={again} onChange={(e) => setAgain(e.target.value)} minLength={6} required autoComplete="new-password" /></label>
      <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Change password"}</Button>
      {msg && <p className={`text-sm ${msg.ok ? "text-success" : "text-destructive"}`}>{msg.text}</p>}
    </form>
  );
}

export function SignOutEverywhere() {
  const router = useRouter();
  async function go() { await createClient().auth.signOut({ scope: "global" }); router.push("/login"); router.refresh(); }
  return <Button variant="outline" onClick={go}>Sign out everywhere</Button>;
}
