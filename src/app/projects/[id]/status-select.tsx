"use client";
import { setStatus } from "../actions";
import { hidden, selectCls, STATUSES } from "../shared";

/** Saves as soon as the value changes; the button only shows when JS is off. */
export function StatusSelect({ id, status }: { id: number; status: string }) {
  return (
    <form action={setStatus} className="flex items-center gap-2">
      {hidden("id", id)}
      <label className="text-sm font-medium" htmlFor="status">Status</label>
      <select id="status" name="status" defaultValue={status} className={selectCls} onChange={(e) => e.currentTarget.form?.requestSubmit()}>
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      <noscript><button type="submit" className="h-9 rounded-lg border px-3 text-sm">Save</button></noscript>
    </form>
  );
}
