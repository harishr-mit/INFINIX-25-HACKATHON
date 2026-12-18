"use client";
import { useState, type ReactNode } from "react";

export function LeftTabs({ desc, subs, count }: { desc: ReactNode; subs: ReactNode; count: number }) {
  const [tab, setTab] = useState<"d" | "s">("d");
  const t = (k: "d" | "s", label: string) => (
    <button onClick={() => setTab(k)} className={`border-b-2 px-3 py-2 text-sm ${tab === k ? "border-foreground font-medium" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{label}</button>
  );
  return (
    <div className="space-y-3">
      <div className="flex border-b">{t("d", "Description")}{t("s", `Submissions (${count})`)}</div>
      {tab === "d" ? desc : subs}
    </div>
  );
}
