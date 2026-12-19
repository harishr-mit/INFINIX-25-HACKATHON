// node --env-file=.env.local scripts/seed-demo.ts   (idempotent: wipes and regenerates the demo accounts' data only)
// Demo accounts: <name>@placeprep.demo, password demo-pass-123. Generates ~90 days of believable, self-consistent history
// (heatmap rhythm, trends, streaks, goals computed from the real counts) and prints each student's readiness at the end.
// Never touches non-demo users (matched by the @placeprep.demo email). Auth user_metadata is left alone (handles are set elsewhere).
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { computeReadiness, type Dataset } from "../src/lib/analytics/readiness.ts";
import { goalPace, progress, type Activity, type Goal } from "../src/lib/analytics/goals.ts";
import { streaks } from "../src/lib/analytics/streak.ts";

const DEMO_PASSWORD = "demo-pass-123";
const DAYS = 90;
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const ok = <T>(r: { data: T; error: { message: string } | null }, what: string) => { if (r.error) throw new Error(`${what}: ${r.error.message}`); return r.data; };
const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "");

let seed = 20261219;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296); // deterministic
const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];
const shuffle = <T>(a: T[]) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const wpick = <T>(items: [T, number][]) => { let r = rnd() * items.reduce((s, i) => s + i[1], 0); for (const [v, w] of items) if ((r -= w) <= 0) return v; return items[0][0]; };

// ---- time helpers: all demo activity lives in IST so "evening" means evening for the audience
const H = 3600000, DAY = 86400000, IST = 5.5 * H;
const NOW = Date.now();
const midnightIST = (() => { const d = new Date(NOW + IST); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - IST; })();
const at = (daysAgo: number, hour: number) => Math.min(midnightIST - daysAgo * DAY + hour * H, NOW - 5 * 60000);
const iso = (t: number) => new Date(t).toISOString();
const fut = (daysAhead: number, hour: number) => midnightIST + daysAhead * DAY + hour * H; // future instant (at() clamps to now)
const slot = (daysAhead: number, hour: number) => new Date(fut(daysAhead, hour) + IST).toISOString().slice(0, 16); // datetime-local value, IST wall clock
const istDay = (t: number) => new Date(t + IST).toISOString().slice(0, 10);
const dayStr = (daysAgo: number) => istDay(midnightIST - daysAgo * DAY + 12 * H);

// chronotypes: [hour, weight]
const NIGHT: [number, number][] = [[19, 3], [20, 4], [21, 4], [22, 3], [23, 1]];
const EVENING: [number, number][] = [[17, 2], [18, 4], [19, 4], [20, 3], [21, 1]];
const MORNING: [number, number][] = [[6, 2], [7, 4], [8, 3], [9, 1], [18, 2], [19, 2]];
const MIXED: [number, number][] = [[8, 2], [13, 2], [16, 2], [19, 3], [21, 2], [22, 1]];

type Student = {
  name: string; skill: number; base: number; trend: number; cov: number; wk: number; hours: [number, number][];
  aptA: number; aptB: number; nQuiz: number; ivA: number; ivB: number; nIv: number; streak: number; quiet: number; nExp: number; nProj: number;
  college: string; branch: string; year: number; cgpa: number; company: string; langs: [string, number][];
};
// skill/cov drive solve volume; trend>0 improving, <0 declining; aptA->aptB quiz accuracy; ivA->ivB mean rubric (1-5)
const students: Student[] = [
  { name: "Aarav Sharma", skill: 0.85, base: 0.8, trend: 0.7, cov: 0.7, wk: 0.9, hours: NIGHT, aptA: 0.62, aptB: 0.9, nQuiz: 34, ivA: 3.0, ivB: 4.5, nIv: 6, streak: 14, quiet: 0, nExp: 4, nProj: 4, college: "PSG Tech", branch: "CSE", year: 4, cgpa: 8.9, company: "Amazon", langs: [["python", 5], ["cpp", 3], ["java", 1]] },
  { name: "Diya Menon", skill: 0.75, base: 0.7, trend: 0.3, cov: 0.55, wk: 1.1, hours: MORNING, aptA: 0.68, aptB: 0.84, nQuiz: 26, ivA: 3.3, ivB: 4.2, nIv: 5, streak: 6, quiet: 0, nExp: 3, nProj: 3, college: "NIT Trichy", branch: "IT", year: 4, cgpa: 8.6, company: "Freshworks", langs: [["java", 4], ["python", 3]] },
  { name: "Rohan Iyer", skill: 0.6, base: 0.55, trend: 0.2, cov: 0.4, wk: 0.7, hours: EVENING, aptA: 0.5, aptB: 0.68, nQuiz: 20, ivA: 2.6, ivB: 3.5, nIv: 4, streak: 0, quiet: 2, nExp: 2, nProj: 3, college: "VIT Vellore", branch: "CSE", year: 3, cgpa: 7.9, company: "Zoho", langs: [["python", 3], ["javascript", 3], ["java", 1]] },
  { name: "Sneha Reddy", skill: 0.5, base: 0.6, trend: -0.1, cov: 0.32, wk: 1.2, hours: MIXED, aptA: 0.66, aptB: 0.62, nQuiz: 18, ivA: 3.0, ivB: 3.1, nIv: 4, streak: 3, quiet: 0, nExp: 2, nProj: 3, college: "Anna University", branch: "ECE", year: 3, cgpa: 7.6, company: "TCS Digital", langs: [["python", 4], ["cpp", 2]] },
  { name: "Karthik Raj", skill: 0.4, base: 0.4, trend: 0.5, cov: 0.24, wk: 0.8, hours: NIGHT, aptA: 0.4, aptB: 0.62, nQuiz: 16, ivA: 2.2, ivB: 3.2, nIv: 3, streak: 0, quiet: 3, nExp: 2, nProj: 2, college: "SRM", branch: "EEE", year: 4, cgpa: 7.2, company: "Infosys", langs: [["java", 4], ["python", 2]] },
  { name: "Meera Nair", skill: 0.7, base: 0.45, trend: 0.1, cov: 0.46, wk: 1.3, hours: MORNING, aptA: 0.74, aptB: 0.82, nQuiz: 22, ivA: 3.4, ivB: 4.0, nIv: 4, streak: 2, quiet: 0, nExp: 3, nProj: 3, college: "PSG Tech", branch: "CSE", year: 4, cgpa: 8.4, company: "Zoho", langs: [["cpp", 4], ["python", 2]] },
  { name: "Vikram Singh", skill: 0.3, base: 0.35, trend: -0.9, cov: 0.1, wk: 0.6, hours: NIGHT, aptA: 0.58, aptB: 0.34, nQuiz: 12, ivA: 2.8, ivB: 1.9, nIv: 3, streak: 0, quiet: 13, nExp: 2, nProj: 2, college: "SRM", branch: "ECE", year: 3, cgpa: 6.8, company: "Infosys", langs: [["python", 4], ["java", 1]] },
  { name: "Ananya Das", skill: 0.55, base: 0.65, trend: 0.15, cov: 0.36, wk: 1.0, hours: EVENING, aptA: 0.55, aptB: 0.72, nQuiz: 24, ivA: 2.9, ivB: 3.7, nIv: 4, streak: 9, quiet: 0, nExp: 3, nProj: 3, college: "Anna University", branch: "IT", year: 3, cgpa: 8.1, company: "Freshworks", langs: [["javascript", 4], ["python", 3]] },
];
const interviewers = ["Priya Venkat (SDE, Zoho)", "Arjun Kapoor (SDE-2, Freshworks)"];

// ---- real, public problems (LeetCode / Codeforces) used for the "logged solves" feature
type Logged = { title: string; topic: string; difficulty: "easy" | "medium" | "hard"; platform: string; url?: string };
const lc = (t: string, s: string, topic: string, difficulty: Logged["difficulty"]): Logged => ({ title: t, topic, difficulty, platform: "LeetCode", url: `https://leetcode.com/problems/${s}/` });
const cf = (t: string, id: string, topic: string): Logged => ({ title: t, topic, difficulty: "easy", platform: "Codeforces", url: `https://codeforces.com/problemset/problem/${id}` });
const LOGGED: Logged[] = [
  lc("Two Sum", "two-sum", "hashing", "easy"), lc("Group Anagrams", "group-anagrams", "hashing", "medium"), lc("Top K Frequent Elements", "top-k-frequent-elements", "hashing", "medium"), lc("LRU Cache", "lru-cache", "hashing", "medium"),
  lc("3Sum", "3sum", "two-pointers", "medium"), lc("Container With Most Water", "container-with-most-water", "two-pointers", "medium"), lc("Trapping Rain Water", "trapping-rain-water", "two-pointers", "hard"),
  lc("Best Time to Buy and Sell Stock", "best-time-to-buy-and-sell-stock", "arrays", "easy"), lc("Maximum Subarray", "maximum-subarray", "arrays", "medium"), lc("Product of Array Except Self", "product-of-array-except-self", "arrays", "medium"),
  lc("Merge Intervals", "merge-intervals", "intervals", "medium"), lc("Insert Interval", "insert-interval", "intervals", "medium"), lc("Non-overlapping Intervals", "non-overlapping-intervals", "greedy", "medium"),
  lc("Valid Parentheses", "valid-parentheses", "stacks", "easy"), lc("Min Stack", "min-stack", "stacks", "medium"), lc("Daily Temperatures", "daily-temperatures", "stacks", "medium"), lc("Largest Rectangle in Histogram", "largest-rectangle-in-histogram", "stacks", "hard"),
  lc("Binary Search", "binary-search", "binary-search", "easy"), lc("Search in Rotated Sorted Array", "search-in-rotated-sorted-array", "binary-search", "medium"), lc("Find Minimum in Rotated Sorted Array", "find-minimum-in-rotated-sorted-array", "binary-search", "medium"), lc("Koko Eating Bananas", "koko-eating-bananas", "binary-search", "medium"),
  lc("Climbing Stairs", "climbing-stairs", "dp", "easy"), lc("House Robber", "house-robber", "dp", "medium"), lc("Coin Change", "coin-change", "dp", "medium"), lc("Longest Increasing Subsequence", "longest-increasing-subsequence", "dp", "medium"), lc("Word Break", "word-break", "dp", "medium"), lc("Edit Distance", "edit-distance", "dp", "hard"),
  lc("Longest Substring Without Repeating Characters", "longest-substring-without-repeating-characters", "sliding-window", "medium"), lc("Minimum Window Substring", "minimum-window-substring", "sliding-window", "hard"), lc("Longest Repeating Character Replacement", "longest-repeating-character-replacement", "sliding-window", "medium"),
  lc("Valid Anagram", "valid-anagram", "strings", "easy"), lc("Longest Palindromic Substring", "longest-palindromic-substring", "strings", "medium"), lc("Jump Game", "jump-game", "greedy", "medium"), lc("Gas Station", "gas-station", "greedy", "medium"),
  lc("Pow(x, n)", "powx-n", "math", "medium"), lc("Happy Number", "happy-number", "math", "easy"),
  cf("Watermelon", "4/A", "math"), cf("Theatre Square", "1/A", "math"), cf("Way Too Long Words", "71/A", "strings"), cf("Team", "231/A", "math"), cf("Next Round", "158/A", "arrays"), cf("Petya and Strings", "112/A", "strings"),
  { title: "Kadane's Algorithm", topic: "arrays", difficulty: "medium", platform: "GeeksforGeeks" }, { title: "Longest Common Subsequence", topic: "dp", difficulty: "medium", platform: "GeeksforGeeks" },
];

// ---- real public repos so "Browse code" works; matched by stack
const PROJECTS = [
  { title: "Campus Placement Tracker", description: "Full-stack web app to track placement drives, deadlines and application status.", tech_stack: ["React", "Node.js", "MongoDB"], repo: "expressjs/express" },
  { title: "Expense Splitter", description: "Split group expenses, track balances and settle up with minimal transactions.", tech_stack: ["Next.js", "Supabase", "Tailwind"], repo: "vercel/next-learn" },
  { title: "Chess Engine", description: "Minimax with alpha-beta pruning, move ordering and a UCI interface.", tech_stack: ["C++", "Python"], repo: "official-stockfish/Stockfish" },
  { title: "Smart Attendance", description: "Face recognition attendance system for classrooms with a Flask dashboard.", tech_stack: ["Python", "OpenCV", "Flask"], repo: "opencv/opencv" },
  { title: "Portfolio Website", description: "Personal portfolio with project showcase and blog.", tech_stack: ["HTML", "CSS", "JavaScript"], repo: "bchiang7/v4" },
  { title: "Library Management System", description: "Spring Boot service for issuing, returning and fining library books.", tech_stack: ["Java", "Spring Boot", "MySQL"], repo: "spring-projects/spring-petclinic" },
  { title: "Algorithm Visualizer", description: "Interactive visualizer for sorting, graph and DP algorithms.", tech_stack: ["React", "TypeScript", "Tailwind"], repo: "trekhleb/javascript-algorithms" },
  { title: "Resume Analyzer API", description: "REST API that scores resumes against a job description.", tech_stack: ["Python", "FastAPI", "PostgreSQL"], repo: "fastapi/full-stack-fastapi-template" },
  { title: "Real-time Chat App", description: "WebSocket chat with rooms and read receipts.", tech_stack: ["Node.js", "Socket.io", "React"], repo: "socketio/chat-example" },
  { title: "Blog Platform", description: "Markdown blog with auth and comments.", tech_stack: ["Django", "Python", "PostgreSQL"], repo: "django/django" },
];
const PROJ_ORDER: number[][] = [[0, 1, 6, 7], [5, 4, 8], [1, 3, 4], [4, 9, 3], [3, 4], [2, 6, 1], [4, 8], [8, 0, 9]]; // per student

// ---- mock interview experiences (the logged-experiences feature)
const EXP = [
  { company: "Zoho", role: "Software Developer", type: "Technical", round: "Round 1", mode: "online", details: "Two array problems and one on string manipulation. Interviewer asked for time and space complexity after each solution." },
  { company: "Freshworks", role: "Associate Software Engineer", type: "Coding Round", round: "Round 2", mode: "online", details: "One medium DP problem (coin change variant) and a short discussion on REST API design." },
  { company: "TCS Digital", role: "Digital Engineer", type: "HR", round: "Final HR", mode: "in_person", details: "Questions on strengths, weaknesses, relocation and a project walkthrough." },
  { company: "Infosys", role: "Systems Engineer", type: "Technical", round: "Round 1", mode: "phone", details: "OOPs, DBMS joins and normalization, plus one SQL query on the spot." },
  { company: "Amazon", role: "SDE Intern", type: "Coding Round", round: "Online Assessment", mode: "online", details: "Two coding questions in 90 minutes: sliding window and a graph BFS. Passed with all test cases on the first." },
  { company: "Zoho", role: "Software Developer", type: "Managerial", round: "Round 3", mode: "in_person", details: "Walkthrough of a college project and how I would scale it. Asked about teamwork and conflicts." },
  { company: "Freshworks", role: "Software Engineer", type: "System Design", round: "Round 3", mode: "online", details: "Design a URL shortener: API, schema, caching and rate limiting." },
  { company: "Cognizant", role: "Programmer Analyst", type: "Behavioral", round: "Round 2", mode: "online", details: "Situational questions using the STAR format and a short group discussion." },
];
const FEEDBACK = {
  strengths: ["Clear thought process and structured answers.", "Strong fundamentals and good complexity analysis.", "Friendly, confident and open to hints."],
  improvements: ["Think aloud earlier when stuck.", "Cover edge cases before coding.", "Go deeper on system design trade-offs."],
  suggestions: ["Practise two timed mediums a day.", "Revise OS and DBMS basics.", "Do more mock interviews with a timer."],
  comments: ["Good session overall.", "Solid attempt, keep practising.", "Would be happy to interview again."],
};

async function demoUsers() {
  const out = new Map<string, string>(); // email -> id
  for (let page = 1; ; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`listUsers: ${error.message}`);
    for (const u of data.users) if (u.email?.endsWith("@placeprep.demo")) out.set(u.email, u.id);
    if (data.users.length < 200) return out;
  }
}
const existing = await demoUsers();
async function ensureUser(name: string, email: string) {
  if (existing.has(email)) return existing.get(email)!;
  const { data, error } = await sb.auth.admin.createUser({ email, password: DEMO_PASSWORD, email_confirm: true, user_metadata: { full_name: name } });
  if (error) throw new Error(`createUser ${email}: ${error.message}`);
  return data.user.id;
}

// goals.status / goals.priority come from supabase/migrations/goal_status.sql, which may not have been run yet: only write them if present
const hasCol = async (c: string) => !(await sb.from("goals").select(c).limit(1)).error;
const [hasStatus, hasPriority] = [await hasCol("status"), await hasCol("priority")];
const topics = ok(await sb.from("topics").select("id, slug, name, area").order("sort"), "topics");
const dsaTopics = topics.filter((t) => t.area === "dsa");
const topicBySlug = new Map(topics.map((t) => [t.slug, t]));
const problems = ok(await sb.from("problems").select("id, topic_id, difficulty"), "problems");
const quizzes = ok(await sb.from("quizzes").select("id, kind, topic_id, time_limit_s, questions, topics(slug)"), "quizzes");
const practice = quizzes.filter((q) => q.kind === "practice"), mock = quizzes.find((q) => q.kind === "mock");
const tmpl = ok(await sb.from("question_templates").select("type, question"), "templates");

// profiles + ids
const ids: string[] = [];
for (const s of students) ids.push(await ensureUser(s.name, `${slug(s.name.split(" ")[0])}@placeprep.demo`));
const ivIds: string[] = [];
for (const name of interviewers) ivIds.push(await ensureUser(name, `${slug(name.split(" ")[0])}@placeprep.demo`));
const adminId = await ensureUser("Demo Admin", "admin@placeprep.demo");

for (const [i, s] of students.entries()) {
  ok(await sb.from("profiles").update({
    full_name: s.name, college: s.college, branch: s.branch, year: s.year, cgpa: s.cgpa, role: "student", interviewer_status: i === 2 ? "pending" : "none", // Rohan = pending applicant for the admin screen
    target_roles: i % 3 === 0 ? ["SDE", "Backend Developer"] : i % 3 === 1 ? ["SDE", "Full Stack Developer"] : ["Software Engineer"], target_companies: [s.company, pick(["Amazon", "Zoho", "Freshworks", "Microsoft", "TCS Digital"])].filter((v, k, a) => a.indexOf(v) === k),
    created_at: iso(at(DAYS + 2 + (i % 4), 10)),
  }).eq("id", ids[i]).select("id"), "profile");
}
for (const id of ivIds) ok(await sb.from("profiles").update({ role: "interviewer", interviewer_status: "approved", college: "Industry", branch: "SDE", created_at: iso(at(DAYS + 20, 10)) }).eq("id", id).select("id"), "interviewer");
ok(await sb.from("profiles").update({ role: "admin", interviewer_status: "approved", created_at: iso(at(DAYS + 30, 10)) }).eq("id", adminId).select("id"), "demo admin");

// wipe everything demo-owned (cascades take care of scores, milestones, links, feedback); also test junk left on the demo admin
const wipeIds = [...ids, adminId];
for (const [tb, col] of [["submissions", "user_id"], ["manual_solves", "user_id"], ["quiz_attempts", "user_id"], ["interview_requests", "student_id"], ["goals", "user_id"], ["planner_tasks", "user_id"], ["projects", "user_id"], ["notifications", "user_id"], ["interview_experiences", "user_id"]] as const)
  { const r = await sb.from(tb).delete().in(col, wipeIds); if (r.error) throw new Error(`wipe ${tb}: ${r.error.message}`); }
await sb.from("notifications").delete().in("user_id", ivIds);

const summary: string[] = [];

for (const [si, s] of students.entries()) {
  const id = ids[si];
  const x = (d: number) => 1 - d / DAYS; // 0 oldest .. 1 today

  // ---------- active days: rhythm = base pace * trend * weekday bias, minus a few gaps; streak/quiet overrides
  const gaps = new Set<number>();
  for (let g = 0; g < 3; g++) { const start = 16 + Math.floor(rnd() * 66), len = 3 + Math.floor(rnd() * 4); for (let k = 0; k < len; k++) gaps.add(start + k); }
  const active: number[] = []; // days ago, oldest first
  for (let d = DAYS - 1; d >= 0; d--) {
    const wd = new Date(midnightIST - d * DAY + 12 * H).getUTCDay(); // 0 Sun
    const p = clamp(s.base * (1 + s.trend * (x(d) - 0.5) * 1.4) * (wd === 0 || wd === 6 ? s.wk : 1.05), 0.02, 0.97);
    let on = rnd() < p && !gaps.has(d);
    if (s.streak && d < s.streak) on = true;
    if (s.streak && d === s.streak) on = false;
    if (!s.streak && d < s.quiet) on = false;
    if (!s.streak && s.quiet && d === s.quiet) on = true;
    if (on) active.push(d);
  }
  const hour = () => wpick(s.hours) + rnd() * 0.9;

  // ---------- DSA solves: per-topic coverage around s.cov, easier problems tend to come first
  const solved: { id: number; topic_id: number | null; difficulty: string }[] = [];
  for (const t of dsaTopics) {
    const ps = problems.filter((p) => p.topic_id === t.id);
    const k = Math.round(ps.length * clamp(s.cov + (rnd() - 0.5) * 0.32, 0, 1));
    solved.push(...[...ps].sort((a, b) => ({ easy: 0, medium: 1, hard: 2 }[a.difficulty as "easy"] + rnd() * 1.4) - ({ easy: 0, medium: 1, hard: 2 }[b.difficulty as "easy"] + rnd() * 1.4)).slice(0, k));
  }
  const order = [...solved].sort((a, b) => ({ easy: 0, medium: 1.1, hard: 2.4 }[a.difficulty as "easy"] + rnd() * 1.6) - ({ easy: 0, medium: 1.1, hard: 2.4 }[b.difficulty as "easy"] + rnd() * 1.6));
  // allocate the solves over active days, weighted by the trend (improving students solve more lately)
  const w = active.map((d) => Math.max(0.12, 1 + s.trend * (x(d) - 0.5) * 2));
  const cum = w.reduce<number[]>((a, v) => (a.push((a.at(-1) ?? 0) + v), a), []);
  const dayOfSolve = order.map((_, j) => { const target = ((j + rnd()) / order.length) * cum.at(-1)!; return Math.max(0, cum.findIndex((c) => c >= target)); });
  const solvedIds = new Set(order.map((p) => p.id));
  const unsolved = problems.filter((p) => !solvedIds.has(p.id));
  const lang = () => wpick(s.langs);
  const failStatus = () => pick(["wrong", "wrong", "wrong", "error", "tle"]);
  const subs: Record<string, unknown>[] = [];
  const sub = (p: { id: number }, t: number, status: string, language: string) => subs.push({ user_id: id, problem_id: p.id, language, code: "# demo submission", status, created_at: iso(t) });
  const perDay = new Map<number, number>(); // events so far per day: spaces the times within a session
  const dayHour = new Map<number, number>();
  const when = (d: number) => { const h0 = dayHour.get(d) ?? (dayHour.set(d, hour()), dayHour.get(d)!); const n = perDay.get(d) ?? 0; perDay.set(d, n + 1); return at(d, h0 + n * (0.15 + rnd() * 0.5)); };
  order.forEach((p, j) => {
    const d = active[dayOfSolve[j]];
    if (d === undefined) return;
    const lng = lang(), fails = rnd() < 0.78 - s.skill * 0.55 ? 1 + Math.floor(rnd() * 2) : 0;
    for (let f = 0; f < fails; f++) sub(p, when(d), failStatus(), lng);
    sub(p, when(d), "accepted", lng);
    if (rnd() < 0.08) sub(p, when(d), "accepted", lang()); // re-solved in another language
  });
  // attempts that never got accepted (more for weaker students) on active days
  for (const d of active) if (unsolved.length && rnd() < (1 - s.skill) * 0.55) { const p = pick(unsolved), l = lang(); for (let f = 0, n = 1 + Math.floor(rnd() * 2); f < n; f++) sub(p, when(d), failStatus(), l); }

  // ---------- logged solves (LeetCode / Codeforces / GFG) on active days
  const nManual = Math.round(s.cov * 36 + 2);
  const manual: Record<string, unknown>[] = shuffle(LOGGED).slice(0, nManual).map((m) => {
    const d = pick(active);
    return { user_id: id, title: m.title, url: m.url ?? null, platform: m.platform, topic_id: topicBySlug.get(m.topic)?.id ?? null, difficulty: m.difficulty, solved_at: iso(when(d)) };
  });

  // every active day must show up in the heatmap/streak: give event-less days one attempted problem
  const seen = new Set([...subs.map((r) => r.created_at as string), ...manual.map((m) => m.solved_at as string)].map((t) => istDay(Date.parse(t))));
  for (const d of active) if (!seen.has(istDay(at(d, 12)))) { const p = pick(problems), l = lang(); sub(p, when(d), solvedIds.has(p.id) ? "wrong" : failStatus(), l); }

  // ---------- aptitude attempts: every topic at least twice, accuracy follows aptA -> aptB, last attempts sit near the trend
  const bias: Record<string, number> = { quant: (rnd() - 0.5) * 0.14, logical: (rnd() - 0.5) * 0.14, verbal: (rnd() - 0.5) * 0.14 };
  const qdays = active.length ? Array.from({ length: s.nQuiz }, () => pick(active)).sort((a, b) => b - a) : [];
  const queue = shuffle([...practice, ...practice]);
  const quiz: Record<string, unknown>[] = [];
  const attempts: Dataset["attempts"] = [];
  qdays.forEach((d, k) => {
    const q = k < queue.length ? queue[k] : rnd() < 0.14 && mock ? mock : pick(practice);
    const area = ((q.topics as unknown as { slug: string } | null)?.slug ?? "mock-").split("-")[0];
    const total = (q.questions as unknown[]).length;
    const acc = clamp(lerp(s.aptA, s.aptB, x(d)) + (bias[area] ?? 0) + (rnd() - 0.5) * 0.14, 0.15, 0.98);
    const score = Math.round(acc * total), t = when(d);
    const secs = Math.round(q.time_limit_s * clamp(0.62 - s.skill * 0.32 + (1 - x(d)) * 0.08 + rnd() * 0.14, 0.25, 0.95));
    quiz.push({ user_id: id, quiz_id: q.id, score, total, time_taken_s: secs, created_at: iso(t) });
    attempts.push({ topic_id: q.topic_id, score, total, time_taken_s: secs, created_at: iso(t) });
  });

  // ---------- mock interviews with the 5-criteria rubric the app uses
  const RUB = ["problem_solving", "communication", "code_quality", "technical_depth", "confidence"];
  const off = Object.fromEntries(RUB.map((k) => [k, (rnd() - 0.5) * 0.9]));
  const TYPES = ["dsa", "core_cs", "hr", "dsa", "system_design", "dsa", "hr", "core_cs"];
  const TOPICS: Record<string, string[][]> = {
    dsa: [["Arrays", "Hashing"], ["DP", "Greedy"], ["Strings", "Sliding Window"], ["Binary Search", "Two Pointers"], ["Stacks", "Intervals"]],
    hr: [["Introduction", "Projects"], ["Strengths", "Teamwork"]], system_design: [["URL shortener", "Caching"], ["Rate limiter"]], core_cs: [["OS", "DBMS"], ["Computer Networks", "OOPs"]],
  };
  const NOTES = ["Good approach, work on edge cases.", "Clear communication; needs deeper complexity analysis.", "Solid fundamentals. Practise more mediums.", "Confident delivery, review OS basics.", "Strong problem decomposition; code could be cleaner.", "Improved a lot since the last round. Keep explaining trade-offs.", "Needs to slow down and clarify requirements first."];
  const ivRows: { type: string; topics: string[]; scheduled: number; rubric: Record<string, number>; rating: number | null; notes: string; questions: string[] }[] = [];
  for (let k = 0; k < s.nIv; k++) {
    const frac = s.nIv > 1 ? k / (s.nIv - 1) : 1;
    const dAgo = Math.max(s.quiet + 1, Math.round(lerp(78, 8, frac) + (rnd() - 0.5) * 6));
    const type = TYPES[(k + si) % TYPES.length], mean = lerp(s.ivA, s.ivB, frac);
    const rubric = Object.fromEntries(RUB.map((key) => [key, clamp(Math.round(mean + off[key] + (rnd() - 0.5) * 0.8), 1, 5)]));
    const avg = Object.values(rubric).reduce((a, b) => a + b, 0) / RUB.length;
    ivRows.push({ type, topics: pick(TOPICS[type]), scheduled: at(dAgo, 16 + Math.floor(rnd() * 4)), rubric, rating: rnd() < 0.75 ? clamp(Math.round(avg + (rnd() - 0.3)), 2, 5) : null, notes: NOTES[(k + si) % NOTES.length], questions: tmpl.filter((t) => t.type === type).slice(k % 2, (k % 2) + 3).map((t) => t.question) });
  }
  ivRows.sort((a, b) => a.scheduled - b.scheduled);
  const ivData: Dataset["interviews"] = ivRows.map((r) => ({ status: "completed", type: r.type, topics: r.topics, at: iso(r.scheduled), rubric: r.rubric }));

  // ---------- goals: targets are derived from the real counts so progress never contradicts the dashboard
  const act: Activity = { problems, submissions: subs.map((r) => ({ problem_id: r.problem_id as number, status: r.status as string, created_at: r.created_at as string })), manual: manual.map((m) => ({ topic_id: m.topic_id as number | null, solved_at: m.solved_at as string })), attempts, interviews: ivRows.map((r) => ({ status: "completed", at: iso(r.scheduled) })) };
  const arrays = topicBySlug.get("arrays")!.id, dp = topicBySlug.get("dp")!.id, bs = topicBySlug.get("binary-search")!.id;
  type GIn = { title: string; created: number; due: number; want: "done" | "doing" | "todo"; metric?: string; topic_id?: number; priority?: string };
  const mkGoal = (g: GIn) => {
    const metric = g.metric ?? "problems_solved", topic_id = g.topic_id ?? null;
    const probe: Goal = { id: 0, kind: "target", title: g.title, metric, topic_id, target_value: 1, due_date: dayStr(g.due), done: false, created_at: iso(at(g.created, 9)) };
    const cur = progress(probe, act).current; // progress since creation, exactly what the Goals page will show
    const target = metric === "quiz_accuracy" ? (g.want === "done" ? Math.max(40, cur - 3) : Math.min(95, cur + 5))
      : metric === "interviews_done" ? (g.want === "done" ? Math.max(1, Math.min(cur, 2)) : cur + 1)
      : g.want === "done" ? Math.max(1, Math.floor(cur * 0.9)) : Math.max(cur + 2, Math.ceil(cur * 1.45) + 1);
    return { kind: "target", title: g.title.replace("{t}", String(target)), metric, topic_id, target_value: target, due_date: probe.due_date, created_at: probe.created_at, done: g.want === "done", status: g.want, priority: g.priority ?? "medium" };
  };
  const goalDefs = [
    mkGoal({ title: "Solve {t} problems", created: 42, due: 12, want: "done", priority: "high" }),
    mkGoal({ title: "Solve {t} Arrays problems", created: 30, due: 8, want: "done", topic_id: arrays, priority: "medium" }),
    mkGoal({ title: "Complete {t} mock interviews", created: 60, due: -14, want: "doing", metric: "interviews_done", priority: "high" }),
    mkGoal({ title: "Reach {t}% in aptitude quizzes", created: 30, due: -21, want: "doing", metric: "quiz_accuracy", priority: "medium" }),
    mkGoal({ title: "Solve {t} Dynamic Programming problems", created: 20, due: -18, want: "doing", topic_id: dp, priority: "high" }),
    mkGoal({ title: "Solve {t} Binary Search problems", created: 6, due: -12, want: "todo", topic_id: bs, priority: "low" }),
    mkGoal({ title: "Reach {t} problems solved before placement season", created: 14, due: -30, want: "doing", priority: "medium" }),
  ];
  const todos = [
    { title: "Update resume", done: true, status: "done", priority: "high", due_date: dayStr(55) },
    { title: "Register on the campus placement portal", done: true, status: "done", priority: "high", due_date: dayStr(40) },
    { title: "Prepare a 2-minute self introduction", done: false, status: "doing", priority: "medium", due_date: dayStr(-3) },
    { title: "Polish GitHub README for top project", done: false, status: "todo", priority: "low", due_date: dayStr(-8) },
    { title: "Apply to 5 companies this week", done: false, status: "todo", priority: "high", due_date: dayStr(-5) },
  ].slice(0, 3 + (si % 3)).map((t) => ({ kind: "todo", metric: null, topic_id: null, target_value: null, created_at: iso(at(60, 9)), ...t }));
  const goalRows = [...goalDefs.slice(0, 5 + (si % 3)), ...todos].map((g) => {
    const { status, priority, ...rest } = g as typeof g & { priority?: string };
    return { ...rest, ...(hasStatus ? { status } : {}), ...(hasPriority ? { priority: priority ?? "medium" } : {}), user_id: id };
  });
  const goalOut = ok(await sb.from("goals").insert(goalRows).select("*"), "goals");

  // ---------- planner: a task trail on most active days (older days mostly done), a real plan for today and tomorrow
  const doneRate = clamp(0.45 + s.skill * 0.5, 0.4, 0.92);
  const TASK = ["Solve 2 array problems", "Revise DP notes", "Take an aptitude quiz", "Practise {t} for 45 minutes", "Review yesterday's wrong submissions", "Mock interview prep: 3 HR questions", "Read OS notes: scheduling", "Solve 1 medium and 1 easy problem", "Quant drill: percentages and profit/loss", "Update the project README"];
  const planner: Record<string, unknown>[] = [];
  const goalIds = goalOut.filter((g) => g.kind === "target").map((g) => g.id);
  for (const d of active.filter((d) => d <= 45 && d >= 1)) for (let k = 0, n = 1 + Math.floor(rnd() * 3); k < n; k++)
    planner.push({ user_id: id, date: dayStr(d), title: pick(TASK).replace("{t}", pick(dsaTopics).name), goal_id: rnd() < 0.3 ? pick(goalIds) : null, done: rnd() < doneRate });
  const goalToday = goalOut.find((g) => g.kind === "target" && !g.done);
  for (const [k, title] of ["Solve 2 problems (goal: " + (goalOut.find((g) => g.metric === "problems_solved" && !g.done)?.title ?? "daily practice") + ")", "Take an aptitude quiz aiming for 85%+", "Revise DP notes", "Review last mock interview feedback"].entries())
    planner.push({ user_id: id, date: dayStr(0), title, goal_id: k === 0 ? goalToday?.id ?? null : null, done: k === 0 ? rnd() < 0.7 : k === 2 ? rnd() < 0.3 : false });
  planner.push({ user_id: id, date: dayStr(-1), title: "Solve 2 problems from the roadmap", goal_id: null, done: false }, { user_id: id, date: dayStr(-1), title: "Mock interview: system design basics", goal_id: null, done: false });

  // ---------- projects: statuses and milestones agree (completed = all done, active = some open, idea = none)
  const STATUS = ["completed", "active", "active", "completed", "idea"];
  const projRows = PROJ_ORDER[si].slice(0, s.nProj).map((pi, k) => ({ pi, k, st: STATUS[(k + si) % STATUS.length] === "completed" && s.skill < 0.35 && k === 0 ? "active" : STATUS[(k + si) % STATUS.length] }));
  for (const { pi, k, st } of projRows) {
    const pr = PROJECTS[pi];
    const created = ok(await sb.from("projects").insert({ user_id: id, title: pr.title, description: pr.description, tech_stack: pr.tech_stack, status: st, github_url: st === "idea" ? null : `https://github.com/${pr.repo}`, created_at: iso(at(78 - k * 22, 11)) }).select("id").single(), "project");
    const MS = ["Design & plan", "Core features", "Testing", "Deploy"];
    const doneN = st === "completed" ? 4 : st === "idea" ? 0 : 1 + ((si + k) % 3); // active: 1-3 of 4
    ok(await sb.from("project_milestones").insert(MS.map((title, i) => ({ project_id: created.id, title, done: i < doneN, due: dayStr(78 - k * 22 - (i + 1) * 12) }))), "milestones");
  }

  // ---------- readiness check (same code the dashboard uses)
  const goalsForPace: Goal[] = goalOut.map((g) => ({ id: g.id, kind: g.kind, title: g.title, metric: g.metric, topic_id: g.topic_id, target_value: g.target_value, due_date: g.due_date, done: g.done, created_at: g.created_at }));
  const ds: Dataset = { topics, problems, submissions: act.submissions.map((r) => ({ ...r, language: "x" })), manual: manual.map((m) => ({ topic_id: m.topic_id as number | null, difficulty: m.difficulty as string, solved_at: m.solved_at as string })), attempts, interviews: ivData };
  const rd = computeReadiness(ds, goalPace(goalsForPace, act));
  const allDates = [...subs.map((r) => r.created_at as string), ...manual.map((m) => m.solved_at as string), ...quiz.map((q) => q.created_at as string), ...ivData.map((i) => i.at)];
  const st = streaks(allDates);

  // ---------- insert activity
  for (let i = 0; i < subs.length; i += 500) ok(await sb.from("submissions").insert(subs.slice(i, i + 500)), "submissions");
  if (manual.length) ok(await sb.from("manual_solves").insert(manual), "manual_solves");
  if (quiz.length) ok(await sb.from("quiz_attempts").insert(quiz), "quiz_attempts");
  if (planner.length) ok(await sb.from("planner_tasks").insert(planner), "planner");

  // ---------- interviews (requests + scores) and notifications
  const notes: Record<string, unknown>[] = [{ user_id: id, title: "Welcome to PlacePrep", body: "Start with the Dashboard: it shows your weakest topics and what to practise next.", link: "/dashboard", read: true, created_at: iso(at(DAYS + 2 - (si % 4), 10.5)) }];
  const completedIds: number[] = [];
  for (const r of ivRows) {
    const req = ok(await sb.from("interview_requests").insert({ student_id: id, interviewer_id: pick(ivIds), type: r.type, topics: r.topics, preferred_slots: pick(["Weekdays after 6 pm", "Evenings", "Weekend mornings"]), status: "completed",
      scheduled_at: iso(r.scheduled), meet_link: "https://meet.google.com/abc-defg-hij", created_at: iso(r.scheduled - (2 + Math.floor(rnd() * 3)) * DAY) }).select("id").single(), "interview");
    ok(await sb.from("interview_scores").insert({ request_id: req.id, rubric: r.rubric, questions: r.questions, notes: r.notes, student_rating: r.rating, created_at: iso(r.scheduled + H) }), "score");
    completedIds.push(req.id);
    notes.push({ user_id: id, title: "Interview scored", body: `Your ${r.type.replace("_", " ")} mock interview was scored. Open it to read the feedback.`, link: `/interviews/${req.id}`, read: true, created_at: iso(r.scheduled + 2 * H) });
  }
  const upcoming = [[0, "scheduled"], [2, "scheduled"], [4, "scheduled"], [5, "open"], [1, "open"], [3, "open"], [7, "scheduled"]] as const;
  const mine = upcoming.filter(([i]) => i === si);
  if (si === 0) mine.push([0, "open"]);
  if (si === 6) mine.push([6, "open"]);
  for (const [, kind] of mine) {
    const type = pick(["dsa", "hr", "system_design", "core_cs"]);
    const sched = kind === "scheduled";
    const req = ok(await sb.from("interview_requests").insert({ student_id: id, type, topics: pick(TOPICS[type]), preferred_slots: [slot(1, 18), slot(2, 19), slot(4, 10)].join(","), created_at: iso(at(1, 12)),
      ...(sched ? { status: "scheduled", interviewer_id: pick(ivIds), scheduled_at: iso(fut(2, 19)), meet_link: "https://meet.google.com/abc-defg-hij" } : { status: "open" }) }).select("id").single(), "request");
    if (sched) notes.push({ user_id: id, title: "Interview scheduled", body: `Your ${type.replace("_", " ")} mock interview is booked for ${new Date(fut(2, 19) + IST).toISOString().slice(0, 10)} at 7:00 pm. Open it for the meeting link.`, link: `/interviews/${req.id}`, read: false, created_at: iso(at(0, 9)) });
  }
  if (s.skill < 0.6 || si === 1) ok(await sb.from("interview_requests").insert({ student_id: id, type: "hr", topics: ["Introduction"], preferred_slots: "Evenings", status: "cancelled", created_at: iso(at(35, 12)) }), "cancelled request");
  const hit = goalOut.filter((g) => g.done && g.kind === "target");
  for (const g of hit) notes.push({ user_id: id, title: "Goal reached", body: `You reached your goal "${g.title}". Nice work.`, link: "/goals", read: true, created_at: iso(at(14 + Math.floor(rnd() * 20), 20)) });
  if (st.current >= 7) notes.push({ user_id: id, title: `${st.current}-day streak`, body: "You have practised every day for over a week. Keep it going.", link: "/dashboard", read: false, created_at: iso(at(0, 8)) });
  const nearGoal = goalOut.find((g) => g.kind === "target" && !g.done && g.metric === "problems_solved");
  if (nearGoal) notes.push({ user_id: id, title: "Goal almost done", body: `You are close to finishing "${nearGoal.title}". Open Goals to see what is left.`, link: "/goals", read: false, created_at: iso(at(1, 19)) });
  if (active.length && active[active.length - 1] >= 7) notes.push({ user_id: id, title: "We miss you", body: `You have not practised for ${active[active.length - 1]} days. Even one easy problem keeps the habit alive.`, link: "/dsa", read: false, created_at: iso(at(0, 9)) });
  ok(await sb.from("notifications").insert(notes), "notifications");

  // ---------- logged interview experiences (+ public feedback on most)
  for (let k = 0; k < s.nExp; k++) {
    const e = EXP[(si * 3 + k * 2) % EXP.length];
    const ex = ok(await sb.from("interview_experiences").insert({ user_id: id, company: k === 0 ? s.company : e.company, role: e.role, interview_date: dayStr(60 - k * 17 - (si % 5)), type: e.type, round: e.round, mode: e.mode, details: e.details, created_at: iso(at(60 - k * 17, 20)) }).select("id").single(), "experience");
    const fb = k < s.nExp - 1 || si < 3;
    const link = ok(await sb.from("experience_links").insert({ experience_id: ex.id, token: randomBytes(32).toString("base64url"), status: fb ? "used" : "active", used_at: fb ? iso(at(58 - k * 17, 12)) : null }).select("id").single(), "link");
    if (fb) {
      const m = lerp(s.ivA, s.ivB, k / Math.max(1, s.nExp - 1)) + 0.2;
      const ratings = Object.fromEntries(["communication", "confidence", "technical_skills", "problem_solving", "technical_knowledge", "critical_thinking", "adaptability", "clarity", "professionalism", "overall"].map((c) => [c, clamp(Math.round(m + (rnd() - 0.5) * 1.4), 1, 5)]));
      ok(await sb.from("experience_feedback").insert({ link_id: link.id, experience_id: ex.id, ratings, strengths: pick(FEEDBACK.strengths), improvements: pick(FEEDBACK.improvements), suggestions: pick(FEEDBACK.suggestions), comments: pick(FEEDBACK.comments), submitted_at: iso(at(58 - k * 17, 12)) }), "feedback");
    }
    if (k === 0) ok(await sb.from("experience_notes").insert({ experience_id: ex.id, user_id: id, body: "Revise sliding window and complexity analysis before the next round." }), "exp note");
  }

  summary.push(`${s.name.padEnd(13)} readiness ${String(rd.overall).padStart(2)} (dsa ${rd.dsa}, apt ${rd.aptitude})  streak ${st.current}/${st.longest}  subs ${subs.length} (${subs.filter((r) => r.status === "accepted").length} AC, ${order.length} distinct)  logged ${manual.length}  quiz ${quiz.length}  iv ${ivRows.length}  goals ${goalOut.length}  planner ${planner.length}  notif ${notes.length}  active days ${active.length}`);
}

console.log(summary.join("\n"));
console.log(`seeded ${students.length} students (+${interviewers.length} interviewers); password for all demo accounts: ${DEMO_PASSWORD}`);
