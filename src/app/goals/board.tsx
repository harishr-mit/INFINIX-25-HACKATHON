"use client";
import { useOptimistic, useState, useTransition, type ReactNode } from "react";
import { moveGoal } from "./actions";

export type Status = "todo" | "doing" | "done";
export type Card = { id: number; status: Status; movable: boolean; node: ReactNode };
const COLS: { key: Status; label: string; dot: string }[] = [
  { key: "todo", label: "To do", dot: "bg-slate-400" },
  { key: "doing", label: "In progress", dot: "bg-indigo-400" },
  { key: "done", label: "Done", dot: "bg-green-500" },
];

/** Jira-style board: drag a to-do between columns (or use the arrows). Measurable goals are placed automatically from progress. */
export function Board({ cards }: { cards: Card[] }) {
  const [view, move] = useOptimistic(cards, (cur, m: { id: number; status: Status }) => cur.map((c) => (c.id === m.id ? { ...c, status: m.status } : c)));
  const [, start] = useTransition();
  const [over, setOver] = useState<Status | null>(null);
  const go = (id: number, status: Status) => start(async () => { move({ id, status }); await moveGoal(id, status); });

  return (
    <div className="grid gap-3 md:grid-cols-3">
      {COLS.map((col, i) => {
        const list = view.filter((c) => c.status === col.key);
        return (
          <div key={col.key}
            onDragOver={(e) => { e.preventDefault(); setOver(col.key); }} onDragLeave={() => setOver(null)}
            onDrop={(e) => { e.preventDefault(); setOver(null); const id = Number(e.dataTransfer.getData("text/plain")); const c = view.find((x) => x.id === id); if (c?.movable && c.status !== col.key) go(id, col.key); }}
            className={`min-h-40 space-y-2 rounded-lg border bg-muted/30 p-2 transition-colors ${over === col.key ? "border-indigo-400 bg-indigo-500/10" : ""}`}>
            <div className="flex items-center gap-2 px-1 text-sm font-medium"><span className={`size-2 rounded-full ${col.dot}`} />{col.label}<span className="ml-auto text-xs font-normal text-muted-foreground">{list.length}</span></div>
            {list.map((c) => (
              <div key={c.id} draggable={c.movable} onDragStart={(e) => e.dataTransfer.setData("text/plain", String(c.id))}
                className={`rounded-md border bg-card p-2 text-sm shadow-sm ${c.movable ? "cursor-grab active:cursor-grabbing" : ""}`}>
                {c.node}
                <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                  {c.movable ? (
                    <><button type="button" disabled={i === 0} onClick={() => go(c.id, COLS[i - 1].key)} className="rounded px-1.5 py-0.5 hover:bg-muted disabled:invisible" aria-label="move left">←</button>
                      <button type="button" disabled={i === 2} onClick={() => go(c.id, COLS[i + 1].key)} className="rounded px-1.5 py-0.5 hover:bg-muted disabled:invisible" aria-label="move right">→</button></>
                  ) : <span title="Measurable goals move between columns by themselves as you make progress">Auto-tracked</span>}
                </div>
              </div>
            ))}
            {!list.length && <div className="px-1 py-4 text-center text-xs text-muted-foreground">Nothing here</div>}
          </div>
        );
      })}
    </div>
  );
}
