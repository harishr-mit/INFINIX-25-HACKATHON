"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, PartyPopper, X, Brain, Mic, Target } from "lucide-react";
import { PlatformBadge, GradientText, type Platform } from "@/components/kit";
import { saveHandles } from "@/lib/integrations/handles-actions";
import type { Handles } from "@/lib/integrations/types";
import type { HandlePreview } from "@/app/api/handle-check/route";

const HANDLE_RE = /^[A-Za-z0-9_.-]{1,40}$/;
const CARDS = [
  { key: "leetcode", title: "LeetCode", hint: "Your username from leetcode.com/u/<username>", ph: "e.g. Ankita809" },
  { key: "codeforces", title: "Codeforces", hint: "Your handle from codeforces.com/profile/<handle>", ph: "e.g. tourist" },
  { key: "github", title: "GitHub", hint: "Your username from github.com/<username>", ph: "e.g. torvalds" },
] as const;
type State = { status: "idle" | "checking" | "ok" | "bad"; preview?: HandlePreview };

function useCheck(platform: string, value: string): State {
  const [s, setS] = useState<State & { for?: string }>({ status: "idle" });
  useEffect(() => {
    const v = value.trim();
    if (!v) return;
    if (!HANDLE_RE.test(v)) { const t = setTimeout(() => setS({ status: "bad", for: v }), 0); return () => clearTimeout(t); }
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      setS({ status: "checking", for: v });
      try {
        const r = await fetch(`/api/handle-check?platform=${platform}&handle=${encodeURIComponent(v)}`, { signal: ctl.signal });
        setS(r.ok ? { status: "ok", preview: await r.json(), for: v } : { status: "bad", for: v });
      } catch { /* aborted by a newer keystroke */ }
    }, 500);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [platform, value]);
  return value.trim() ? (s.for === value.trim() ? s : { status: "checking" }) : { status: "idle" };
}

function HandleCard({ c, value, onChange, onState }: { c: (typeof CARDS)[number]; value: string; onChange: (v: string) => void; onState: (s: State["status"]) => void }) {
  const st = useCheck(c.key, value);
  useEffect(() => onState(st.status), [st.status, onState]);
  const p = st.preview;
  const ring = st.status === "ok" ? "ring-success/50" : st.status === "bad" ? "ring-destructive/50" : "ring-white/10";
  return (
    <div className="glass lift fade-up p-5">
      <div className="flex items-center justify-between"><PlatformBadge platform={c.key as Platform} size={18} /><span className="text-xs text-muted-foreground">optional</span></div>
      <h3 className="mt-3 font-semibold">{c.title}</h3>
      <p className="text-xs text-muted-foreground">{c.hint}</p>
      <div className={`mt-3 flex items-center gap-2 rounded-lg bg-white/5 px-3 ring-1 transition ${ring}`}>
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={c.ph} autoComplete="off" spellCheck={false} maxLength={40} aria-label={`${c.title} handle`}
          className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/60" />
        {st.status === "checking" && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        {st.status === "ok" && <Check className="size-4 text-success" />}
        {st.status === "bad" && <X className="size-4 text-destructive" />}
      </div>
      <div className="mt-3 min-h-12 text-sm" aria-live="polite">
        {st.status === "ok" && p && (
          <div className="fade-up flex items-center gap-3 rounded-lg bg-success/10 p-2 ring-1 ring-success/30">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.avatar ? <img src={p.avatar} alt="" className="size-9 rounded-full object-cover" /> : <span className="grid size-9 place-items-center rounded-full bg-white/10 text-xs">{p.handle[0]?.toUpperCase()}</span>}
            <div className="min-w-0"><div className="truncate font-medium">{p.name || p.handle}</div><div className="text-xs text-muted-foreground">{p.headline}</div></div>
          </div>
        )}
        {st.status === "bad" && <p className="text-destructive">We could not find that account. Check the spelling.</p>}
      </div>
    </div>
  );
}

export function ConnectForm({ initial }: { initial: Handles }) {
  const router = useRouter();
  const [vals, setVals] = useState<Record<string, string>>({ leetcode: initial.leetcode ?? "", codeforces: initial.codeforces ?? "", github: initial.github ?? "" });
  const [states, setStates] = useState<Record<string, State["status"]>>({});
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const blocked = Object.values(states).some((s) => s === "bad" || s === "checking");
  const connected = CARDS.filter((c) => states[c.key] === "ok").length;

  const save = () => start(async () => {
    const fd = new FormData();
    CARDS.forEach((c) => fd.set(c.key, vals[c.key].trim()));
    const r = await saveHandles(fd);
    if (!r.ok) return setErr(r.error ?? "Could not save");
    setDone(true);
    setTimeout(() => { router.push("/dashboard"); router.refresh(); }, 1600);
  });

  if (done) return (
    <div className="grid min-h-[70vh] place-items-center text-center">
      <div className="fade-up">
        <div className="mx-auto grid size-20 place-items-center rounded-full bg-brand-gradient glow"><PartyPopper className="size-9" /></div>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight">You are <GradientText>connected</GradientText></h1>
        <p className="mt-2 text-muted-foreground">Building your readiness score...</p>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-8 py-4">
      <header className="fade-up text-center">
        <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-5xl">Connect your <GradientText>accounts</GradientText></h1>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">Paste your public handles. No passwords, no API keys. We read public stats only and merge them into one readiness score.</p>
      </header>
      <div className="grid gap-4 md:grid-cols-3">
        {CARDS.map((c) => <HandleCard key={c.key} c={c} value={vals[c.key]} onChange={(v) => setVals((s) => ({ ...s, [c.key]: v }))} onState={(st) => setStates((s) => (s[c.key] === st ? s : { ...s, [c.key]: st }))} />)}
      </div>
      <div className="glass fade-up flex flex-wrap items-center gap-x-6 gap-y-2 p-4 text-sm">
        <PlatformBadge platform="builtin" />
        <span className="text-muted-foreground">Already connected:</span>
        {[[Brain, "Aptitude quizzes"], [Mic, "Mock interviews"], [Target, "Goals"]].map(([I, l]) => { const Icon = I as typeof Brain; return <span key={l as string} className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-success" /><Icon className="size-4 text-primary" />{l as string}</span>; })}
      </div>
      {err && <p className="text-center text-sm text-destructive">{err}</p>}
      <div className="flex flex-col items-center gap-2">
        <button onClick={save} disabled={pending || blocked} className="glow h-12 rounded-xl bg-brand-gradient px-8 font-medium transition hover:brightness-110 disabled:opacity-50">
          {pending ? "Saving..." : connected ? `Save ${connected} account${connected > 1 ? "s" : ""} and continue` : "Save and continue"}
        </button>
        <button onClick={() => router.push("/dashboard")} className="text-sm text-muted-foreground hover:text-foreground">Skip for now</button>
      </div>
    </div>
  );
}
