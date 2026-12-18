import type { ReactNode } from "react";

/** A titled chart with a "View data" table underneath (the accessible alternative to the plot). */
export function ChartCard({ title, note, table, children }: { title: string; note?: string; table?: { head: string[]; rows: (string | number)[][] }; children: ReactNode }) {
  return (
    <div className="rounded-lg border p-4">
      <h3 className="text-sm font-medium">{title}</h3>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
      <div className="mt-2">{children}</div>
      {table && (
        <details className="mt-2 text-xs text-muted-foreground">
          <summary className="cursor-pointer">View data</summary>
          <table className="mt-1 w-full"><thead><tr>{table.head.map((h) => <th key={h} className="py-0.5 text-left font-medium">{h}</th>)}</tr></thead>
            <tbody>{table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="py-0.5">{c}</td>)}</tr>)}</tbody></table>
        </details>
      )}
    </div>
  );
}

export const Tile = ({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) => (
  <div className="rounded-lg border p-4"><div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div><div className="text-3xl font-semibold">{value}</div>{sub && <div className="text-xs text-muted-foreground">{sub}</div>}</div>
);
