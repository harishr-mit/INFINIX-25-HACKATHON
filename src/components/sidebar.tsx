"use client";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, LayoutDashboard, Code2, Brain, Mic, FolderGit2, Target, Settings, Shield, User, LogOut, Menu, X, Sparkles } from "lucide-react";

type Item = { href: string; label: string; hint: string; icon: typeof Bell };
const study: Item[] = [
  { href: "/dashboard", label: "Dashboard", hint: "Your progress and what to work on next", icon: LayoutDashboard },
  { href: "/dsa", label: "DSA practice", hint: "Solve problems and log ones you solved elsewhere", icon: Code2 },
  { href: "/aptitude", label: "Aptitude quizzes", hint: "Timed quizzes: quant, logical, verbal", icon: Brain },
  { href: "/interviews", label: "Mock interviews", hint: "Book a practice interview and get scored", icon: Mic },
  { href: "/projects", label: "Projects", hint: "Your projects, milestones and code", icon: FolderGit2 },
  { href: "/goals", label: "Goals & planner", hint: "Set goals and plan today", icon: Target },
];
const account: Item[] = [
  { href: "/notifications", label: "Notifications", hint: "Updates about your interviews", icon: Bell },
  { href: "/profile", label: "Profile", hint: "Your details, roles and links", icon: User },
  { href: "/settings", label: "Settings", hint: "Password and sessions", icon: Settings },
];
const adminItem: Item = { href: "/admin", label: "Admin", hint: "Cohort overview and interviewer approvals", icon: Shield };

export function Sidebar({ unread = 0, isAdmin = false }: { unread?: number; isAdmin?: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // pick up notifications created by other users (layouts do not re-render on their own)
  useEffect(() => { const t = setInterval(() => router.refresh(), 30000); return () => clearInterval(t); }, [router]);
  useEffect(() => { const id = setTimeout(() => setOpen(false), 0); return () => clearTimeout(id); }, [path]); // close the mobile menu after navigating
  if (path.startsWith("/login") || path.startsWith("/feedback/")) return null;
  const out = async () => { await createClient().auth.signOut({ scope: "local" }); router.push("/login"); router.refresh(); };

  const link = ({ href, label, hint, icon: Icon }: Item) => {
    const active = path === href || path.startsWith(href + "/") || (href === "/dsa" && (path.startsWith("/log") || path.startsWith("/problems")));
    return (
      <Link key={href} href={href} title={hint} aria-current={active ? "page" : undefined}
        className="nav-link flex items-center gap-3 rounded-md px-3 py-[0.45rem] text-[0.92rem] text-sidebar-foreground/90">
        <Icon className="size-[1.15rem] shrink-0" /> {label}
        {href === "/notifications" && unread > 0 && <span className="ml-auto rounded-full bg-[var(--warm)] px-2 text-xs font-semibold text-black" aria-label={`${unread} unread`}>{unread}</span>}
      </Link>
    );
  };
  const head = (t: string) => <div className="px-3 pb-1 pt-3 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">{t}</div>;

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-3 border-b border-sidebar-border bg-sidebar/95 px-4 backdrop-blur md:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="grid size-10 place-items-center rounded-md hover:bg-muted"><Menu className="size-5" /></button>
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-primary" /> PlacePrep</Link>
        {unread > 0 && <Link href="/notifications" aria-label={`${unread} unread notifications`} className="ml-auto flex items-center gap-1 rounded-full bg-[var(--warm)] px-2 py-1 text-xs font-semibold text-black"><Bell className="size-3.5" />{unread}</Link>}
      </header>
      {open && <div className="fixed inset-0 z-40 bg-black/60 md:hidden" onClick={() => setOpen(false)} aria-hidden />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar p-3 transition-transform md:sticky md:top-0 md:z-auto md:h-screen md:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between px-2 py-2">
          <Link href="/dashboard" className="flex items-center gap-2 text-lg font-semibold"><Sparkles className="size-5 text-primary" /> PlacePrep</Link>
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="grid size-9 place-items-center rounded-md hover:bg-muted md:hidden"><X className="size-5" /></button>
        </div>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-0.5">
          {isAdmin && <>{head("Manage")}{link(adminItem)}</>}
          {head("Prepare")}
          {study.map(link)}
        </nav>
        <nav aria-label="Account" className="mt-2 flex flex-col gap-0.5 border-t border-sidebar-border pt-1">
          {head("Account")}
          {account.map(link)}
          <button onClick={out} className="nav-link mt-1 flex items-center gap-3 rounded-md px-3 py-[0.45rem] text-left text-[0.92rem] text-muted-foreground hover:text-foreground"><LogOut className="size-[1.15rem]" /> Sign out</button>
        </nav>
      </aside>
    </>
  );
}
