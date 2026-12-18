import Link from "next/link";

/** Underlined tab strip of links; each tab is its own route. */
function TabStrip({ items, active }: { items: [href: string, label: string][]; active: string }) {
  return (
    <div className="flex gap-1 border-b">
      {items.map(([href, label]) => (
        <Link key={href} href={href} aria-current={href === active ? "page" : undefined}
          className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors ${href === active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{label}</Link>
      ))}
    </div>
  );
}

/** Code area: roadmap, all problems, solves logged from other sites. */
export function PracticeTabs({ active }: { active: "roadmap" | "all" | "log" }) {
  return <TabStrip active={{ roadmap: "/dsa", all: "/problems", log: "/log" }[active]} items={[["/dsa", "Problem roadmap"], ["/problems", "All problems"], ["/log", "My solves from other sites"]]} />;
}

/** Mock interviews area: peer practice booked here vs. a log of interviews held anywhere. */
export function InterviewTabs({ active }: { active: "peer" | "log" }) {
  return <TabStrip active={active === "peer" ? "/interviews" : "/interviews/experiences"} items={[["/interviews", "Practice with a peer"], ["/interviews/experiences", "Interview log"]]} />;
}
