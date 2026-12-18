# 04 Aptitude quizzes

Code: `src/app/aptitude/*`, `content/quizzes.json`, `content/questions.json`

| ID | Test | Expected | Type | Result |
|-|-|-|-|-|
| APT-01 | `/aptitude` list | Quantitative, Logical, Verbal topics + mixed mock test; recent accuracy/time per topic | M | |
| APT-02 | Open a quiz | Start screen: question count, time limit, "timer starts when you press Start" | M | |
| APT-03 | Press Start | Timer counts down from limit; red under 60 s | M | |
| APT-04 | Pick an option, change it, clear it | Selection updates; "Clear answer" resets to unanswered | M | |
| APT-05 | Previous / Next buttons | Disabled at first/last question | M | |
| APT-06 | Question-number grid | Jumps to question; answered cells shaded; current ringed | M | |
| APT-07 | Progress bar | Width = current/total | M | |
| APT-08 | "x of n answered" counter | Matches answers | M | |
| APT-09 | Submit with unanswered questions | First click shows warning with unanswered count, button becomes "Yes, submit" | M | |
| APT-10 | Confirm submit | Result page: `score/total (pct%)` and time taken | M | |
| APT-11 | Result review | Correct option ✓ green, wrong pick ✗ red, "(not answered)" for blanks | M | |
| APT-12 | Let timer reach 0:00 | Auto-submits with current answers, once only | M | |
| APT-13 | Double click Submit / timer + click race | Only one `quiz_attempts` row inserted | A | |
| APT-14 | "Try again" | Reloads to the start screen | M | |
| APT-15 | Scoring on server | Score equals matches against `answer_key`; client cannot read `answer_key` before submit | A | |
| APT-16 | Submit answers array with wrong length | Error `bad answers`, nothing stored | A | |
| APT-17 | Unknown quiz id | `no such quiz` error / 404 page | A | |
| APT-18 | Reported time > limit or negative | Clamped to `[0, time_limit_s]` | A | |
| APT-19 | Unauthenticated `submitQuiz` | `unauthorized`, no row | A | |
| APT-20 | Attempt appears in `/aptitude` stats, dashboard quiz trend, heatmap and readiness | Updated after submit | M | |
