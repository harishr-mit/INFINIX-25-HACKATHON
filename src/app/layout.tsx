import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/sidebar";
import { Suspense } from "react";
import { NavProgress } from "@/components/nav-progress";
import { CursorGlow } from "@/components/cursor-glow";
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
  description: "Placement preparation & progress tracking",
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
        <Sidebar unread={unread} isAdmin={isAdmin} />
        <CursorGlow />
        <main className="min-w-0 flex-1 px-4 pb-10 pt-20 sm:px-6 md:p-8">{children}</main>
      </body>
    </html>
  );
}
