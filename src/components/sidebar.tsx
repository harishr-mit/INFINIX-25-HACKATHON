"use client";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { useEffect } from "react";
import { Bell, LayoutDashboard, Code2, ListChecks, Brain, Mic, FolderGit2, Target, Settings, Shield, User } from "lucide-react";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dsa", label: "DSA", icon: Code2 },
  { href: "/log", label: "Problem log", icon: ListChecks },
  { href: "/aptitude", label: "Aptitude", icon: Brain },
  { href: "/interviews", label: "Mock interviews", icon: Mic },
  { href: "/projects", label: "Projects", icon: FolderGit2 },
  { href: "/goals", label: "Goals & planner", icon: Target },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/profile", label: "Profile", icon: User },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/admin", label: "Admin", icon: Shield },
];

export function Sidebar({ unread = 0, isAdmin = false }: { unread?: number; isAdmin?: boolean }) {
  const path = usePathname();
  const router = useRouter();
  // pick up notifications created by other users (layouts do not re-render on their own)
  useEffect(() => { const t = setInterval(() => router.refresh(), 30000); return () => clearInterval(t); }, [router]);
  if (path.startsWith("/login")) return null;
  const out = async () => { await createClient().auth.signOut({ scope: "local" }); router.push("/login"); router.refresh(); };
  return (
    <aside className="w-56 shrink-0 border-r border-sidebar-border bg-sidebar p-3 min-h-screen">
      <div className="px-2 py-3 text-lg font-semibold">PlacePrep</div>
      <nav className="flex flex-col gap-1">
        {nav.filter((n) => isAdmin || n.href !== "/admin").map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent">
            <Icon className="size-4" /> {label}
            {href === "/notifications" && unread > 0 && <span className="ml-auto rounded-full bg-red-600 px-1.5 text-xs text-white">{unread}</span>}
          </Link>
        ))}
      </nav>
      <button onClick={out} className="mt-4 px-2 py-2 text-sm text-muted-foreground hover:text-foreground">Sign out</button>
    </aside>
  );
}
