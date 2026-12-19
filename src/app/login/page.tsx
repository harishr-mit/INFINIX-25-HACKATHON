"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Input } from "@/components/ui/input";
import { BarChart3, Bot, Gauge, Link2, Play, Sparkles } from "lucide-react";
import { PlatformBadge } from "@/components/kit";

const PITCH = [
  { icon: Link2, title: "Connect once", text: "LeetCode, Codeforces and GitHub, merged with built-in practice." },
  { icon: Gauge, title: "One readiness score", text: "See where you stand across coding, projects, aptitude and interviews." },
  { icon: BarChart3, title: "Analytics for everything", text: "Topic matrices, rating curves, heatmaps and consistency." },
  { icon: Bot, title: "AI coach", text: "A plain-words plan for what to fix next." },
];

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (new URLSearchParams(location.search).has("demo")) setTimeout(() => setMsg("Demo account unavailable. Sign in with your own account."), 0); }, []);
  const sb = createClient();
  // already signed in: skip the form
  useEffect(() => { sb.auth.getUser().then(({ data }) => { if (data.user) router.replace("/dashboard"); }); }, [sb, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setBusy(true);
    const { error } = mode === "in"
      ? await sb.auth.signInWithPassword({ email, password })
      : await sb.auth.signUp({ email, password, options: { data: { full_name: name } } });
    if (error) { setBusy(false); return setMsg(error.message); }
    router.push(mode === "up" ? "/profile" : "/dashboard");
    router.refresh();
  }

  const google = () => sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/auth/callback` } });

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden px-5 py-10">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-[-10rem] -z-10 h-[28rem] w-[56rem] -translate-x-1/2 rounded-full bg-primary/25 blur-[120px]" />
      <div className="grid w-full max-w-5xl items-center gap-12 md:grid-cols-[1.1fr_1fr]">
        <section className="fade-up space-y-6">
          <div className="flex items-center gap-2.5 text-2xl font-semibold"><span className="grid size-10 place-items-center rounded-xl bg-brand-gradient"><Sparkles className="size-5" /></span> PlacePrep</div>
          <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">Your placement prep, <span className="text-gradient">one readiness score.</span></h1>
          <p className="text-muted-foreground">Connect your coding accounts and see exactly what to improve next.</p>
          <div className="flex flex-wrap gap-2"><PlatformBadge platform="leetcode" /><PlatformBadge platform="codeforces" /><PlatformBadge platform="github" /><PlatformBadge platform="builtin" /></div>
          <ul className="space-y-4 pt-2">
            {PITCH.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary"><Icon className="size-4.5" /></span>
                <div><div className="font-medium">{title}</div><p className="text-sm text-muted-foreground">{text}</p></div>
              </li>
            ))}
          </ul>
        </section>
        <div className="glass-strong glow fade-up delay-2 w-full max-w-sm space-y-4 justify-self-center p-6">
          <h2 className="text-2xl font-semibold">{mode === "in" ? "Welcome back" : "Create account"}</h2>
          <form onSubmit={submit} className="space-y-3">
            {mode === "up" && <label className="block space-y-1 text-sm"><span className="text-muted-foreground">Full name</span><Input value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" /></label>}
            <label className="block space-y-1 text-sm"><span className="text-muted-foreground">Email</span><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
            <label className="block space-y-1 text-sm"><span className="text-muted-foreground">Password{mode === "up" && <span className="text-xs"> (at least 6 characters)</span>}</span><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={mode === "up" ? 6 : undefined} required autoComplete={mode === "in" ? "current-password" : "new-password"} /></label>
            <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? "Please wait…" : mode === "in" ? "Sign in" : "Sign up"}</Button>
          </form>
          <Button variant="outline" size="lg" className="w-full" onClick={google}>Continue with Google</Button>
          <a href="/login/demo" className={`${buttonVariants({ variant: "secondary", size: "lg" })} w-full`}><Play className="size-4" /> Try the live demo</a>
          <p className="text-center text-xs text-muted-foreground">No sign-up needed. Or <a href="/login/demo?as=weak" className="underline underline-offset-4 hover:text-foreground">view the weak-student demo</a>.</p>
          {msg && <p role="alert" className="text-sm text-red-400">{msg}</p>}
          <button className="text-sm text-primary underline underline-offset-4" onClick={() => setMode(mode === "in" ? "up" : "in")}>
            {mode === "in" ? "No account? Sign up" : "Have an account? Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
}
