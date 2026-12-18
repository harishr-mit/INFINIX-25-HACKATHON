# 06 Interview experiences, notes, public feedback link

Code: `src/app/interviews/experiences/*`, `src/app/feedback/[token]/*`, `src/app/api/feedback/[token]/route.ts`, `src/lib/experiences.ts`, `supabase/migrations/mock_interview.sql`
Requires the migration applied. Public feedback page needs no login.

| ID | Test | Expected | Type | Result |
|-|-|-|-|-|
| EXP-01 | `/interviews/experiences` empty state | Empty message + add form | M | |
| EXP-02 | Create experience (company, role, round, type, mode, date, details) | Redirects to its detail page | M | |
| EXP-03 | Create with a missing required field | Not created | M | |
| EXP-04 | Create with invalid type / mode / date format (crafted) | Not created | A | |
| EXP-05 | Field length limits (120/120/120/40/20/2000) | Truncated to limits | A | |
| EXP-06 | List shows own experiences only | Other users' not visible | M | |
| EXP-07 | Edit experience | Saved, list and detail refresh | M | |
| EXP-08 | Edit another user's experience (crafted) | No change | A | |
| EXP-09 | Delete experience (confirm) | Removed, redirect to list; links, notes, feedback cascade-deleted | M | |
| EXP-10 | Detail page for another user's id | 404 | A | |
| NOTE-01 | Type notes, wait for autosave | "Saved" with time | M | |
| NOTE-02 | Reload | Notes persisted | M | |
| NOTE-03 | Notes 20,000 chars OK, 20,001 rejected | Error "limited to 20,000 characters" | A | |
| NOTE-04 | Save failure (offline) | "Could not save. Try again." | M | |
| NOTE-05 | Notes private: other user cannot read | RLS blocks | A | |
| LINK-01 | Generate feedback link | Link with 43-char token shown, copy button works | M | |
| LINK-02 | Regenerate | Old link stops working (status revoked), new one active | A | |
| LINK-03 | Revoke | Link shows "disabled by the candidate" | M | |
| LINK-04 | Generate/revoke on someone else's experience | No change | A | |
| LINK-05 | Only one active link at a time | Verified in DB | A | |
| FB-01 | Open valid link signed out | Form renders, no sidebar | M | |
| FB-02 | Page shows context (company/role/round) but no sensitive personal data | Only needed fields | M | |
| FB-03 | Invalid token format (short, bad chars) | Not-valid page / 404 | A | |
| FB-04 | Unknown but well-formed token | "not valid" | A | |
| FB-05 | Revoked token | 409 "disabled by the candidate" | A | |
| FB-06 | Submit with all 10 ratings 1–5 + 4 text boxes | `{ok:true}`; link becomes "used" | A | |
| FB-07 | Missing a rating / rating 0 / 6 / 3.5 | 400 "Please rate every category from 1 to 5." | A | |
| FB-08 | Text field > 2000 chars | 400 | A | |
| FB-09 | All text boxes empty | Accepted, stored as null | A | |
| FB-10 | Submit twice with same token | Second gets 409 "already submitted" | A | |
| FB-11 | Two simultaneous submits | Only one succeeds (atomic claim) | A | |
| FB-12 | Insert fails (simulate) | Link reset to active, 500 with retry message | A | |
| FB-13 | Malformed JSON body | 400 "Invalid request." | A | |
| FB-14 | More than 8 requests/min from one IP+token | 429 "Too many attempts" | A | |
| FB-15 | Submitted feedback visible to the candidate | Per-category ratings and text on detail page | M | |
| FB-16 | Feedback feeds dashboard "interviewer feedback" averages | Averages per category correct, 0 when none | M | |
