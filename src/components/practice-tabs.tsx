import Link from "next/link";

/** Tab strip shared by the DSA roadmap and the problem log, so they read as one "Practice" area. */
export function PracticeTabs({ active }: { active: "roadmap" | "all" | "log" }) {
  const tab = (href: string, label: string, on: boolean) => (
    <Link href={href} aria-current={on ? "page" : undefined}
      className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors ${on ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{label}</Link>
  );
  return <div className="flex gap-1 border-b">{tab("/dsa", "Problem roadmap", active === "roadmap")}{tab("/problems", "All problems", active === "all")}{tab("/log", "My solves from other sites", active === "log")}</div>;
}
