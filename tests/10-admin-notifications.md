# 10 Admin and notifications

Code: `src/app/admin/*`, `src/app/notifications/page.tsx`, `src/components/sidebar.tsx`

| ID | Test | Expected | Type | Result |
|-|-|-|-|-|
| ADM-01 | Admin opens `/admin` | Cohort table + interviewer applications section | M | |
| ADM-02 | Student/interviewer opens `/admin` | "Admins only." (no data) | A | |
| ADM-03 | Cohort table columns | Name, college, branch, year and activity metrics per student | M | |
| ADM-04 | Filter by branch | Only that branch; select keeps value | M | |
| ADM-05 | Filter by year | Only that year | M | |
| ADM-06 | Branch + year together; no match | Intersection / empty message | M | |
| ADM-07 | Filter options come from data | Distinct branches, sorted years | M | |
| ADM-08 | Pending list shows P (rohan) | Approve / Reject buttons | M | |
| ADM-09 | Approve P | status `approved`, role `interviewer`, P gets notification, board becomes visible to P | M | |
| ADM-10 | Reject P | status back to `none`, role unchanged, notification sent | M | |
| ADM-11 | Revoke approved interviewer | status `revoked`, role back to `student`, notification | M | |
| ADM-12 | Re-approve a revoked interviewer | Allowed (`revoked → approved`) | M | |
| ADM-13 | Approve someone with status `none` or already approved | No change | A | |
| ADM-14 | Act on an admin account | No change (`role === admin` guard) | A | |
| ADM-15 | Non-admin calls approve/reject/revoke directly | Throws "admins only", no change | A | |
| ADM-16 | Revoked user cannot re-apply | `applyInterviewer` no-ops | A | |
| ADM-17 | Revoked interviewer can no longer accept requests | Accept fails (RLS) | A | |
| NOT-01 | `/notifications` empty | "You are all caught up…" | M | |
| NOT-02 | Lists newest first, max 50, unread in normal text, read dimmed | Correct | M | |
| NOT-03 | Notification link | Opens the related page | M | |
| NOT-04 | "Mark all read" | All read, button disabled, sidebar badge gone | M | |
| NOT-05 | Only own notifications visible | Other user's rows hidden (RLS) | A | |
| NOT-06 | Badge refreshes without reload | Within ~30 s (sidebar poll) after another user triggers one | M | |
| NOT-07 | Events that notify | accept/schedule, score, rating, cancel, approve/reject/revoke each create exactly one | A | |
