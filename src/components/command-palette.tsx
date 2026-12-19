"use client";
import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CornerDownLeft, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { bare } from "@/components/sidebar";

type Cmd = { label: string; kw?: string; hint?: string; href?: string; run?: () => void };
const TABS = [["overview", "Overview"], ["topics", "Topics"], ["leetcode", "LeetCode"], ["codeforces", "Codeforces"], ["github", "GitHub & projects"], ["practice", "Aptitude & interviews"], ["consistency", "Consistency"]];
const PAGES: Cmd[] = [
  { label: "Dashboard", href: "/dashboard" }, { label: "Analytics", href: "/analytics" },
  ...TABS.map(([k, l]) => ({ label: `Analytics: ${l}`, kw: k === "github" ? "github repos commits" : k === "practice" ? "quiz interview" : "", href: `/analytics?tab=${k}` })),
  { label: "Coach", kw: "ai gemini plan chat", href: "/coach" }, { label: "Companies", kw: "target interview google amazon", href: "/companies" }, { label: "Contests", kw: "codeforces leetcode code", href: "/contests" },
  { label: "Practice next", kw: "recommend problems leetcode code", href: "/practice-next" }, { label: "Compare", href: "/compare" }, { label: "Leaderboard", href: "/leaderboard" },
  { label: "Placement report", hint: "printable PDF", href: "/report" }, { label: "DSA", kw: "code coding problems leetcode practice", href: "/dsa" }, { label: "Aptitude", kw: "quiz quant reasoning test", href: "/aptitude" },
  { label: "Mock interviews", kw: "interview mock hr", href: "/interviews" }, { label: "Log solves", kw: "add problem code submit", href: "/log" }, { label: "Goals", kw: "plan todo targets", href: "/goals" }, { label: "Projects", kw: "github repos portfolio", href: "/projects" },
  { label: "Profile", href: "/profile" }, { label: "Settings", href: "/settings" }, { label: "Connected accounts", hint: "LeetCode, Codeforces, GitHub", href: "/onboarding" },
];

/** Subsequence match; lower is better, null = no match. Prefers early and contiguous hits. */
function score(q: string, text: string) {
  const t = text.toLowerCase();
  let at = 0, s = 0, last = -2;
  for (const c of q) {
    const i = t.indexOf(c, at);
    if (i < 0) return null;
    s += i === last + 1 ? 0 : i + 1;
    last = i; at = i + 1;
  }
  return s;
}

export function CommandPalette({ userId }: { userId: string }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);

  const cmds = useMemo<Cmd[]>(() => [
    { label: "Generate AI plan", hint: "action", href: "/coach" },
    { label: "Share my profile", hint: "action", href: `/u/${userId}` },
    { label: "Public profile", href: `/u/${userId}` },
    { label: "Sign out", hint: "action", run: async () => { await createClient().auth.signOut({ scope: "local" }); router.push("/login"); router.refresh(); } },
    ...PAGES,
  ], [userId, router]);
  const results = useMemo(() => {
    const k = q.trim().toLowerCase().replace(/\s+/g, "");
    if (!k) return cmds;
    return cmds.map((c) => [c, [score(k, c.label.replace(/\s+/g, "")), ...(c.kw?.split(" ") ?? []).map((w) => { const s = score(k, w); return s === null ? null : s + 20; })].reduce<number | null>((m, s) => (s === null ? m : m === null ? s : Math.min(m, s)), null)] as const).filter(([, s]) => s !== null).sort((a, b) => a[1]! - b[1]!).map(([c]) => c);
  }, [q, cmds]);

  useEffect(() => {
    const show = () => { setQ(""); setSel(0); setOpen(true); };
    const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => { if (!o) { setQ(""); setSel(0); } return !o; }); } };
    const ext = show;
    window.addEventListener("keydown", key); window.addEventListener("open-palette", ext);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("open-palette", ext); };
  }, []);

  if (!open || bare(path)) return null;
  const go = (c?: Cmd) => { if (!c) return; setOpen(false); if (c.run) c.run(); else if (c.href) router.push(c.href); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") setOpen(false);
    else if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); go(results[sel]); }
  };

  return (
    <div className="fixed inset-0 z-[100] grid place-items-start justify-items-center bg-black/60 px-4 pt-[15vh] backdrop-blur-sm print:hidden" onMouseDown={() => setOpen(false)}>
      <div role="dialog" aria-label="Command palette" className="glass-strong glow w-full max-w-lg overflow-hidden" onMouseDown={(e) => e.stopPropagation()} onKeyDown={onKey}>
        <div className="flex items-center gap-2 border-b border-white/10 px-4">
          <Search className="size-4 text-muted-foreground" />
          <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }} placeholder="Jump to a page or run an action…" aria-label="Search commands" className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
          <kbd className="rounded border border-white/15 px-1.5 text-[0.65rem] text-muted-foreground">esc</kbd>
        </div>
        <ul role="listbox" className="max-h-80 overflow-y-auto p-1.5">
          {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted-foreground">No match</li>}
          {results.map((c, i) => (
            <li key={c.label + i} role="option" aria-selected={i === sel} ref={(el) => { if (el && i === sel) el.scrollIntoView({ block: "nearest" }); }}
              onMouseMove={() => setSel(i)} onClick={() => go(c)}
              className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm ${i === sel ? "bg-primary/20 text-foreground" : "text-foreground/80"}`}>
              <span>{c.label}</span>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">{c.hint}{i === sel && <CornerDownLeft className="size-3.5" />}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
