"use client";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Bell, LayoutDashboard, BarChart3, Bot, Building2, Plug, Code2, Brain, Mic, PenLine, Target, FolderGit2, User, Settings, Shield, LogOut, Menu, X, Sparkles, Swords, Trophy, Crosshair, CalendarClock, FileText, Share2, PanelLeftClose, PanelLeftOpen } from "lucide-react";

type Item = { href: string; label: string; hint: string; icon: typeof Bell };
type Group = { title: string; items: Item[] };
const groups: Group[] = [
  { title: "Overview", items: [
    { href: "/dashboard", label: "Dashboard", hint: "Your readiness score and what to work on next", icon: LayoutDashboard },
    { href: "/analytics", label: "Analytics", hint: "Deep analytics for every source", icon: BarChart3 },
    { href: "/coach", label: "Coach", hint: "AI plan and what to fix next", icon: Bot },
    { href: "/companies", label: "Companies", hint: "Gap analysis for your target companies", icon: Building2 },
  ] },
  { title: "Insights", items: [
    { href: "/contests", label: "Contests", hint: "Upcoming contests and your past performance", icon: CalendarClock },
    { href: "/practice-next", label: "Practice next", hint: "Recommended problems for your weak topics", icon: Crosshair },
    { href: "/compare", label: "Compare", hint: "You versus any handle, side by side", icon: Swords },
    { href: "/leaderboard", label: "Leaderboard", hint: "Cohort ranks", icon: Trophy },
    { href: "/report", label: "Report", hint: "Printable placement readiness report", icon: FileText },
  ] },
  { title: "Platforms", items: [
    { href: "/onboarding", label: "Connected accounts", hint: "LeetCode, Codeforces and GitHub", icon: Plug },
  ] },
  { title: "Practice", items: [
    { href: "/dsa", label: "DSA", hint: "Solve problems in the built-in editor", icon: Code2 },
    { href: "/aptitude", label: "Aptitude", hint: "Timed quizzes: quant, logical, verbal", icon: Brain },
    { href: "/interviews", label: "Mock interviews", hint: "Book a practice interview and get scored", icon: Mic },
    { href: "/log", label: "Log solves", hint: "Record problems you solved elsewhere", icon: PenLine },
  ] },
  { title: "Plan", items: [
    { href: "/goals", label: "Goals", hint: "Set goals and plan today", icon: Target },
    { href: "/projects", label: "Projects", hint: "Your projects, milestones and code", icon: FolderGit2 },
  ] },
];
const account: Item[] = [
  { href: "/profile", label: "Profile", hint: "Your details, roles and links", icon: User },
  { href: "/settings", label: "Settings", hint: "Password and sessions", icon: Settings },
  { href: "/notifications", label: "Notifications", hint: "Updates about your interviews", icon: Bell },
];
const adminItem: Item = { href: "/admin", label: "Admin", hint: "Cohort overview and interviewer approvals", icon: Shield };

/** Routes that render full-bleed without the app shell. */
export const bare = (p: string) => p === "/" || p.startsWith("/login") || p.startsWith("/u/") || p.startsWith("/feedback/");

/** <main> wrapper: app padding inside the shell, none on bare routes (landing, login, public profile). */
export function AppMain({ children }: { children: ReactNode }) {
  const path = usePathname();
  return <main className={bare(path) ? "min-w-0 flex-1" : "min-w-0 flex-1 px-4 pb-10 pt-20 sm:px-6 md:p-8"}>{children}</main>;
}

export function Sidebar({ unread = 0, isAdmin = false, userId }: { unread?: number; isAdmin?: boolean; userId?: string }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  // pick up notifications created by other users (layouts do not re-render on their own)
  useEffect(() => { const t = setInterval(() => router.refresh(), 30000); return () => clearInterval(t); }, [router]);
  useEffect(() => { const id = setTimeout(() => setOpen(false), 0); return () => clearTimeout(id); }, [path]); // close the mobile menu after navigating
  useEffect(() => { const id = setTimeout(() => setCollapsed(localStorage.getItem("sb-collapsed") === "1"), 0); return () => clearTimeout(id); }, []);
  if (bare(path)) return null;
  const toggle = () => setCollapsed((c) => { localStorage.setItem("sb-collapsed", c ? "0" : "1"); return !c; });
  const out = async () => { await createClient().auth.signOut({ scope: "local" }); router.push("/login"); router.refresh(); };
  const hide = collapsed ? "md:hidden" : ""; // labels vanish only on desktop when collapsed; the mobile drawer always shows them

  const link = ({ href, label, hint, icon: Icon }: Item) => {
    const active = path === href || path.startsWith(href + "/") || (href === "/dsa" && path.startsWith("/problems"));
    return (
      <Link key={href} href={href} title={hint} aria-current={active ? "page" : undefined}
        className={`nav-link relative flex items-center gap-3 rounded-lg px-3 py-[0.45rem] text-[0.92rem] text-sidebar-foreground/85 ${collapsed ? "md:justify-center md:px-0" : ""}`}>
        <Icon className="size-[1.15rem] shrink-0" /> <span className={hide}>{label}</span>
        {href === "/notifications" && unread > 0 && <span className={`ml-auto rounded-full bg-[var(--warm)] px-2 text-xs font-semibold text-black ${collapsed ? "md:absolute md:right-1 md:top-0 md:ml-0 md:px-1 md:text-[0.6rem]" : ""}`} aria-label={`${unread} unread`}>{unread}</span>}
      </Link>
    );
  };
  const head = (t: string) => <div className={`px-3 pb-1 pt-4 text-[0.68rem] font-semibold uppercase tracking-wider text-muted-foreground/80 ${hide}`}>{t}</div>;
  const rule = collapsed ? <div className="mx-3 mt-3 hidden border-t border-sidebar-border md:block" /> : null;

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-3 border-b border-sidebar-border bg-background/80 px-4 backdrop-blur-xl md:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="grid size-10 place-items-center rounded-md hover:bg-muted"><Menu className="size-5" /></button>
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-primary" /> PlacePrep</Link>
        {unread > 0 && <Link href="/notifications" aria-label={`${unread} unread notifications`} className="ml-auto flex items-center gap-1 rounded-full bg-[var(--warm)] px-2 py-1 text-xs font-semibold text-black"><Bell className="size-3.5" />{unread}</Link>}
      </header>
      {open && <div className="fixed inset-0 z-40 bg-black/60 md:hidden" onClick={() => setOpen(false)} aria-hidden />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col overflow-y-auto overflow-x-hidden border-r border-sidebar-border bg-sidebar p-3 backdrop-blur-xl transition-[transform,width] duration-200 md:sticky md:top-0 md:z-auto md:h-screen md:translate-x-0 ${collapsed ? "md:w-[4.5rem]" : "md:w-64"} ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className={`flex items-center justify-between px-1 py-2 ${collapsed ? "md:justify-center" : ""}`}>
          <Link href="/dashboard" className="flex items-center gap-2 text-lg font-semibold">
            <span className="grid size-8 place-items-center rounded-lg bg-brand-gradient"><Sparkles className="size-4.5" /></span>
            <span className={`text-gradient ${hide}`}>PlacePrep</span>
          </Link>
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="grid size-9 place-items-center rounded-md hover:bg-muted md:hidden"><X className="size-5" /></button>
        </div>
        <button onClick={() => window.dispatchEvent(new Event("open-palette"))} className={`mt-2 hidden items-center justify-between rounded-lg border border-white/10 px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground md:flex ${collapsed ? "md:hidden" : ""}`} aria-label="Open command palette"><span>Search</span><kbd className="rounded border border-white/15 px-1.5">Ctrl K</kbd></button>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-0.5">
          {isAdmin && <>{head("Manage")}{rule}{link(adminItem)}</>}
          {groups.map((g) => <div key={g.title} className="flex flex-col gap-0.5">{head(g.title)}{rule}{g.items.map(link)}</div>)}
        </nav>
        <nav aria-label="Account" className="mt-2 flex flex-col gap-0.5 border-t border-sidebar-border pt-1">
          {head("Account")}
          {userId && link({ href: `/u/${userId}`, label: "Share profile", hint: "Your public portfolio page", icon: Share2 })}
          {account.map(link)}
          <button onClick={out} className={`nav-link mt-1 flex items-center gap-3 rounded-lg px-3 py-[0.45rem] text-left text-[0.92rem] text-muted-foreground hover:text-foreground ${collapsed ? "md:justify-center md:px-0" : ""}`} title="Sign out"><LogOut className="size-[1.15rem] shrink-0" /> <span className={hide}>Sign out</span></button>
          <button onClick={toggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className={`nav-link mt-1 hidden items-center gap-3 rounded-lg px-3 py-[0.45rem] text-[0.85rem] text-muted-foreground md:flex ${collapsed ? "md:justify-center md:px-0" : ""}`}>
            {collapsed ? <PanelLeftOpen className="size-[1.15rem]" /> : <><PanelLeftClose className="size-[1.15rem]" /> Collapse</>}
          </button>
        </nav>
      </aside>
    </>
  );
}
