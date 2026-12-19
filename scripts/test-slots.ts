// node scripts/test-slots.ts
import assert from "node:assert/strict";
import { parseSlots, slotsFromForm } from "../src/lib/interviews.ts";
assert.deepEqual(parseSlots("2030-01-02T18:00,2030-01-03T10:30"), ["2030-01-02T18:00", "2030-01-03T10:30"]);
assert.equal(parseSlots("Weekdays after 6 pm"), null);
assert.equal(parseSlots(""), null);
const fd = new FormData();
for (const v of ["2030-01-03T10:00", "2020-01-01T10:00", "junk", "2030-01-02T09:00", "2030-01-03T10:00", "2030-02-01T09:00", "2030-03-01T09:00"]) fd.append("slot", v);
assert.deepEqual(slotsFromForm(fd), ["2030-01-02T09:00", "2030-01-03T10:00", "2030-02-01T09:00"]); // past/junk/dupes dropped, sorted, capped at 3
console.log("slots ok");
