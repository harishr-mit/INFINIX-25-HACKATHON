"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BarChart3, Brain, Code2, Mic } from "lucide-react";

const PITCH = [
  { icon: Code2, title: "Practice DSA", text: "Solve topic-wise problems in the built-in editor, judged on test cases. Import your LeetCode history from a CSV." },
  { icon: Brain, title: "Train aptitude", text: "Topic quizzes and timed mocks, with accuracy tracked per topic." },
  { icon: Mic, title: "Mock interviews", text: "Book a peer interviewer, get rubric-based scores and written feedback." },
  { icon: BarChart3, title: "See what to fix", text: "Readiness by topic, streaks and goals show where to spend your next hour." },
];

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const sb = createClient();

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
    <div className="mx-auto mt-10 grid w-full max-w-4xl items-center gap-10 md:mt-20 md:grid-cols-2">
      <section className="space-y-6">
        <div className="text-sm font-medium text-muted-foreground">PlacePrep</div>
        <h1 className="text-4xl font-semibold leading-tight">Your placement prep, in one place.</h1>
        <p className="text-muted-foreground">Track coding practice, projects, aptitude and mock interviews, and see exactly what to improve next.</p>
        <ul className="space-y-4">
          {PITCH.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-3">
              <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
              <div><div className="font-medium">{title}</div><p className="text-sm text-muted-foreground">{text}</p></div>
            </li>
          ))}
        </ul>
      </section>
    <div className="w-full max-w-sm space-y-4 justify-self-center rounded-xl border p-6">
      <h2 className="text-2xl font-semibold">{mode === "in" ? "Sign in" : "Create account"}</h2>
      <form onSubmit={submit} className="space-y-3">
        {mode === "up" && <label className="block space-y-1 text-sm"><span className="text-muted-foreground">Full name</span><Input value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" /></label>}
        <label className="block space-y-1 text-sm"><span className="text-muted-foreground">Email</span><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
        <label className="block space-y-1 text-sm"><span className="text-muted-foreground">Password <span className="text-xs">(at least 6 characters)</span></span><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required autoComplete={mode === "in" ? "current-password" : "new-password"} /></label>
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Please wait…" : mode === "in" ? "Sign in" : "Sign up"}</Button>
      </form>
      <Button variant="outline" className="w-full" onClick={google}>Continue with Google</Button>
      {msg && <p role="alert" className="text-sm text-red-400">{msg}</p>}
      <button className="text-sm text-primary underline underline-offset-4" onClick={() => setMode(mode === "in" ? "up" : "in")}>
        {mode === "in" ? "No account? Sign up" : "Have an account? Sign in"}
      </button>
    </div>
    </div>
  );
}
