import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Sidebar, AppMain } from "@/components/sidebar";
import { Suspense } from "react";
import { NavProgress } from "@/components/nav-progress";
import { CursorGlow } from "@/components/cursor-glow";
import { CommandPalette } from "@/components/command-palette";
import { createClient } from "@/lib/supabase/server";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PlacePrep",
  description: "Connect LeetCode, Codeforces and GitHub. One readiness score, analytics for everything, and an AI coach.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const isAdmin = user ? (await sb.from("profiles").select("role").eq("id", user.id).single()).data?.role === "admin" : false;
  const unread = user ? (await sb.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("read", false)).count ?? 0 : 0;
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex">
        <Suspense><NavProgress /></Suspense>
        <Sidebar unread={unread} isAdmin={isAdmin} userId={user?.id} />
        {user && <CommandPalette userId={user.id} />}
        <CursorGlow />
        <AppMain>{children}</AppMain>
      </body>
    </html>
  );
}
