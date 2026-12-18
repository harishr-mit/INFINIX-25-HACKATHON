# 05 Mock interviews (board, schedule, score, rate)

Code: `src/app/interviews/page.tsx`, `[id]/page.tsx`, `actions.ts`, `src/lib/interviews.ts`
Flow needs two accounts: student (S) and approved interviewer (I). Use two browser profiles.

| ID | Test | Expected | Type | Result |
|-|-|-|-|-|
| INT-01 | S opens `/interviews` | Request form, "My requests", "Become an interviewer" panel | M | |
| INT-02 | S posts request (type, topics `"Arrays, DBMS"`, slots) | Appears in My requests as "Open", topics split into 2 | M | |
| INT-03 | Request with invalid `type` (crafted) | Ignored, nothing inserted | A | |
| INT-04 | Topics > 8 items / slots > 300 chars | Truncated to 8 / 300 | A | |
| INT-05 | Request with no topics | Shows "any topics" | M | |
| INT-06 | S edits own open request (EditBox) | Saved; page shows new values | M | |
| INT-07 | S edits request after it is scheduled | Update has no effect (only while open) | A | |
| INT-08 | S cannot edit another student's request | No change | A | |
| INT-09 | I opens `/interviews` | Board with open count, "Interviews I take", own practice in a collapsed section | M | |
| INT-10 | Board lists only open requests from others | Own requests and non-open ones excluded | M | |
| INT-11 | Board shows student names only (no other personal data) | Name only on the list | M | |
| INT-12 | I opens an open request | Candidate background (college, branch, year, CGPA, targets) + "Accept and schedule" form | M | |
| INT-13 | I accepts with future time + `https://` link | Status "Scheduled", interviewer set, link shown, student gets notification | M | |
| INT-14 | Accept with non-http link (`ftp://`, `javascript:`, empty) | Rejected, stays open | A | |
| INT-15 | Accept with invalid date | Rejected | A | |
| INT-16 | Two interviewers accept the same request at once | Exactly one wins (`status=open` guard) | A | |
| INT-17 | I accepts own request (also interviewer as student) | Rejected (`neq student_id`) | A | |
| INT-18 | Non-approved user calls accept | Rejected by RLS | A | |
| INT-19 | Notification text | "X will take your <type> mock interview on <time>" with link to `/interviews/<id>` | M | |
| INT-20 | Score form shows only to the assigned interviewer while scheduled | Hidden for student, other interviewers, completed requests | M | |
| INT-21 | Score with all 5 rubric values 1–5, template questions ticked, own questions, notes | Status "Completed", result card shows average `x.x/5` | M | |
| INT-22 | Score with a missing rubric value | Not saved | A | |
| INT-23 | Rubric value 0, 6, 2.5, "abc" | Not saved | A | |
| INT-24 | Questions > 30 / notes > 2000 chars | Truncated | A | |
| INT-25 | Template questions match the request type | Only questions for that type listed | M | |
| INT-26 | Submit score twice | One score row (upsert), no duplicate notification spam beyond 1 per submit | A | |
| INT-27 | Student sees result | Rubric lines, questions asked, interviewer notes; notification "Interview scored" | M | |
| INT-28 | S rates interviewer 1–5 once completed | "Candidate rated the interviewer n/5"; interviewer notified | M | |
| INT-29 | Rate before completion / by another student / rating 0 or 6 | Rejected | A | |
| INT-30 | Rate form disappears after rating | Not shown again | M | |
| INT-31 | S cancels open request | Status "Cancelled" | M | |
| INT-32 | S cancels scheduled request | Cancelled, interviewer gets notification | M | |
| INT-33 | Cancel a completed request | No change | A | |
| INT-34 | `/interviews/abc`, `/interviews/99999` | 404 | A | |
| INT-35 | Student A opens student B's request id | 404 (RLS) | A | |
| INT-36 | Apply to be interviewer | Status "pending", message shown; applying again or after revoke does nothing | M | |
