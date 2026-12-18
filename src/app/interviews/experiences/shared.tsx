import { Input } from "@/components/ui/input";
import { MODES, TYPES } from "@/lib/experiences";

type E = { company?: string; role?: string; interview_date?: string; type?: string; round?: string; mode?: string; details?: string | null };
const sel = "h-8 rounded-lg border border-input bg-background px-2.5 text-sm";

const L = ({ t, children, wide }: { t: string; children: React.ReactNode; wide?: boolean }) => <label className={`grid gap-1 text-sm ${wide ? "sm:col-span-2" : ""}`}>{t}{children}</label>;

/** Fields shared by the add and edit forms (visible labels). */
export function ExperienceFields({ e = {} }: { e?: E }) {
  return (
    <>
      <L t="Company name"><Input name="company" required maxLength={120} defaultValue={e.company ?? ""} /></L>
      <L t="Job role"><Input name="role" required maxLength={120} defaultValue={e.role ?? ""} /></L>
      <L t="Interview date"><Input name="interview_date" type="date" required defaultValue={e.interview_date ?? ""} /></L>
      <L t="Interview type"><select name="type" className={sel} defaultValue={e.type ?? "Technical"}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></L>
      <L t="Interview round"><Input name="round" required maxLength={120} placeholder="e.g. Round 1, Final" defaultValue={e.round ?? ""} /></L>
      <L t="Interview mode"><select name="mode" className={sel} defaultValue={e.mode ?? "online"}>{Object.entries(MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></L>
      <L t="Additional details (optional)" wide><textarea name="details" rows={3} maxLength={2000} defaultValue={e.details ?? ""} className="w-full rounded-lg border bg-background p-2.5 text-sm" /></L>
    </>
  );
}
