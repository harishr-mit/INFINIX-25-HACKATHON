import { CalendarClock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { fmtDateTime } from "@/lib/format";
import { MAX_SLOTS, parseSlots } from "@/lib/interviews";

const localNow = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

/** Up to MAX_SLOTS date-time pickers named "slot"; the first is required. */
export function SlotInputs({ defaults = [] }: { defaults?: string[] }) {
  const min = localNow();
  return (
    <fieldset className="grid gap-2 sm:col-span-2">
      <legend className="mb-1 text-sm">Pick up to {MAX_SLOTS} time slots you can do (1 hour each)</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {Array.from({ length: MAX_SLOTS }, (_, i) => (
          <label key={i} className="grid gap-1 text-xs text-muted-foreground">
            {i === 0 ? "Slot 1 (required)" : `Slot ${i + 1} (optional)`}
            <Input type="datetime-local" name="slot" min={min} step={900} required={i === 0} defaultValue={defaults[i] ?? ""} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A request's slots as chips; legacy free text shown as is. */
export function SlotChips({ value }: { value: string | null }) {
  const slots = parseSlots(value);
  if (!slots) return <>{value || "—"}</>;
  return (
    <span className="flex flex-wrap gap-1.5">
      {slots.map((s) => (
        <span key={s} className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs"><CalendarClock className="size-3" />{fmtDateTime(s)}</span>
      ))}
    </span>
  );
}
