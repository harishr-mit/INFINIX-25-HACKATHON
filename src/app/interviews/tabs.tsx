import Link from "next/link";

/** Two areas, named the same everywhere: "Mock interviews" (booked with a peer here) and "Interview log" (interviews held anywhere). */
export function InterviewTabs({ active }: { active: "peer" | "log" }) {
  const items: [string, string, boolean][] = [["/interviews", "Mock interviews", active === "peer"], ["/interviews/experiences", "Interview log", active === "log"]];
  return (
    <div className="flex gap-1 border-b">
      {items.map(([href, label, on]) => (
        <Link key={href} href={href} aria-current={on ? "page" : undefined}
          className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors ${on ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{label}</Link>
      ))}
    </div>
  );
}
