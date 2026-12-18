import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export const hidden = (name: string, value: string | number) => <input type="hidden" name={name} value={value} />;
export const STATUSES = ["idea", "active", "completed"] as const;
const STATUS_STYLE: Record<string, string> = { idea: "text-amber-400", active: "text-primary", completed: "text-green-400" };
export const StatusBadge = ({ status }: { status: string }) => (
  <Badge variant="outline" className={`h-6 px-2.5 text-[0.8rem] capitalize ${STATUS_STYLE[status] ?? ""}`}>{status}</Badge>
);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-12-18" -> "18 Dec 2026" */
export const fmtDate = (d: string) => { const [y, m, day] = d.slice(0, 10).split("-").map(Number); return `${day} ${MONTHS[m - 1]} ${y}`; };
export const selectCls = "h-9 rounded-lg border border-input bg-background px-2.5 text-sm";

export function Field({ label, name, className = "", children, ...rest }: { label: string; name: string; className?: string; children?: React.ReactNode } & React.ComponentProps<"input">) {
  return (
    <label className={`grid gap-1 text-sm font-medium ${className}`}>
      {label}
      {children ?? <Input name={name} className="h-9 text-base sm:text-sm" {...rest} />}
    </label>
  );
}

/** Project fields shared by the add + edit forms (visible labels, no placeholder-as-label). */
export function ProjectFields({ p, withStatus }: { p?: { title: string; description: string | null; tech_stack: string[] | null; github_url: string | null }; withStatus?: boolean }) {
  return (
    <>
      <Field label="Title" name="title" required defaultValue={p?.title} className="sm:col-span-2" />
      <Field label="Short description" name="description" defaultValue={p?.description ?? ""} className="sm:col-span-2" />
      <Field label="Tech stack (comma separated)" name="tech_stack" defaultValue={p?.tech_stack?.join(", ") ?? ""} />
      <Field label="GitHub URL" name="github_url" type="url" defaultValue={p?.github_url ?? ""} />
      {withStatus && (
        <Field label="Status" name="status">
          <select name="status" defaultValue="active" className={selectCls}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        </Field>
      )}
    </>
  );
}
