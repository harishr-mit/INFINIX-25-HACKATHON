"use client";
import { useSyncExternalStore, type ReactNode } from "react";

const KEY = "dashboard-hidden-widgets", EVT = "dashboard-widgets-changed";
const subscribe = (cb: () => void) => { window.addEventListener("storage", cb); window.addEventListener(EVT, cb); return () => { window.removeEventListener("storage", cb); window.removeEventListener(EVT, cb); }; };

/** Widget groups the student can switch on/off; the choice lives in localStorage (all shown on first visit and on the server). */
export function WidgetToggles({ groups }: { groups: { id: string; label: string; node: ReactNode }[] }) {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY) ?? "", () => "");
  const hidden = new Set(raw ? raw.split(",") : []);
  const toggle = (id: string) => {
    const next = new Set(hidden);
    if (!next.delete(id)) next.add(id);
    localStorage.setItem(KEY, [...next].join(","));
    window.dispatchEvent(new Event(EVT));
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">Show:</span>
        {groups.map((g) => (
          <button key={g.id} onClick={() => toggle(g.id)} aria-pressed={!hidden.has(g.id)}
            className={`rounded-full border px-3 py-1 transition-colors ${hidden.has(g.id) ? "text-muted-foreground hover:text-foreground" : "border-primary/50 bg-primary/15 font-medium text-primary"}`}>{hidden.has(g.id) ? "○" : "●"} {g.label}</button>
        ))}
      </div>
      {groups.filter((g) => !hidden.has(g.id)).map((g) => <section key={g.id} className="space-y-3"><h2 className="text-lg font-semibold tracking-tight">{g.label}</h2>{g.node}</section>)}
    </div>
  );
}
