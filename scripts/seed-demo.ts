// node --env-file=.env.local scripts/seed-demo.ts   (idempotent; extended in later phases)
// Demo accounts: <name>@placeprep.demo, password DEMO_PASSWORD. For the hackathon demo only.
import { createClient } from "@supabase/supabase-js";

const DEMO_PASSWORD = "demo-pass-123";
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const ok = <T>(r: { data: T; error: { message: string } | null }, what: string) => { if (r.error) throw new Error(`${what}: ${r.error.message}`); return r.data; };

let seed = 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296); // deterministic
const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];

const COLLEGES = ["PSG Tech", "Anna University", "VIT Vellore", "SRM", "NIT Trichy"];
const BRANCHES = ["CSE", "IT", "ECE", "EEE"];
// skill 0-1: higher = solves more and fails less; pace = chance of being active on a given day
const students = [
  { name: "Aarav Sharma", skill: 0.85, pace: 0.9 }, { name: "Diya Menon", skill: 0.75, pace: 0.8 }, { name: "Rohan Iyer", skill: 0.6, pace: 0.6 },
  { name: "Sneha Reddy", skill: 0.5, pace: 0.7 }, { name: "Karthik Raj", skill: 0.4, pace: 0.4 }, { name: "Meera Nair", skill: 0.7, pace: 0.5 },
  { name: "Vikram Singh", skill: 0.3, pace: 0.3 }, { name: "Ananya Das", skill: 0.55, pace: 0.85 },
];
const interviewers = ["Priya Venkat (SDE, Zoho)", "Arjun Kapoor (SDE-2, Freshworks)"];

async function ensureUser(name: string, email: string) {
  const existing = ok(await sb.from("profiles").select("id, full_name"), "profiles").find((p) => p.full_name === name);
  if (existing) return existing.id as string;
  const { data, error } = await sb.auth.admin.createUser({ email, password: DEMO_PASSWORD, email_confirm: true, user_metadata: { full_name: name } });
  if (error) throw new Error(`createUser ${email}: ${error.message}`);
  return data.user.id;
}
const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "");

const topics = ok(await sb.from("topics").select("id, slug").eq("area", "dsa"), "topics");
const problems = ok(await sb.from("problems").select("id, topic_id, difficulty"), "problems");
const ids: string[] = [];

for (const s of students) {
  const id = await ensureUser(s.name, `${slug(s.name.split(" ")[0])}@placeprep.demo`);
  ids.push(id);
  ok(await sb.from("profiles").update({
    college: pick(COLLEGES), branch: pick(BRANCHES), year: pick([3, 4]), cgpa: +(6.5 + rnd() * 3).toFixed(2),
    target_roles: ["SDE"], target_companies: [pick(["Zoho", "Amazon", "TCS Digital", "Infosys", "Freshworks"])],
    github_url: `https://github.com/${slug(s.name)}`,
  }).eq("id", id).select("id"), "profile");

  // wipe and regenerate 14 days of history
  await sb.from("submissions").delete().eq("user_id", id);
  await sb.from("manual_solves").delete().eq("user_id", id);
  // each student is stronger in 2 random topics and weaker in the rest
  const strong = new Set([pick(topics).id, pick(topics).id]);
  const subs: object[] = [], manual: object[] = [];
  for (let d = 13; d >= 0; d--) {
    if (rnd() > s.pace) continue;
    for (let k = 0, n = 1 + Math.floor(rnd() * 4); k < n; k++) {
      const p = pick(problems);
      const diff = { easy: 0, medium: 0.2, hard: 0.4 }[p.difficulty as "easy"];
      const chance = Math.min(0.95, s.skill + (strong.has(p.topic_id) ? 0.25 : -0.1) - diff);
      const t = new Date(Date.now() - d * 86400000 - Math.floor(rnd() * 8 * 3600000));
      subs.push({ user_id: id, problem_id: p.id, language: pick(["python", "python", "java", "cpp", "javascript"]), code: "# demo data",
        status: rnd() < chance ? "accepted" : pick(["wrong", "wrong", "error", "tle"]), created_at: t.toISOString() });
    }
    if (rnd() < 0.35) manual.push({ user_id: id, title: pick(["Two Sum", "3Sum", "Merge Intervals", "LRU Cache", "Word Break", "Valid Parentheses", "Trapping Rain Water"]),
      platform: pick(["LeetCode", "GeeksforGeeks", "Codeforces"]), topic_id: pick(topics).id, difficulty: pick(["easy", "medium", "hard"]),
      solved_at: new Date(Date.now() - d * 86400000).toISOString() });
  }
  if (subs.length) ok(await sb.from("submissions").insert(subs), "submissions");
  if (manual.length) ok(await sb.from("manual_solves").insert(manual), "manual_solves");
}

// ---- aptitude attempts (P3): accuracy depends on skill + a per-area bias; weaker students are slower
const quizzes = ok(await sb.from("quizzes").select("id, kind, time_limit_s, questions, topics(slug)"), "quizzes");
for (const [si, s] of students.entries()) {
  const id = ids[si];
  await sb.from("quiz_attempts").delete().eq("user_id", id);
  const bias: Record<string, number> = { quant: rnd() * 0.4 - 0.2, logical: rnd() * 0.4 - 0.2, verbal: rnd() * 0.4 - 0.2 };
  const rows: object[] = [];
  for (let d = 13; d >= 0; d--) {
    if (rnd() > s.pace * 0.6) continue;
    for (let k = 0, n = 1 + Math.floor(rnd() * 2); k < n; k++) {
      const q = pick(quizzes);
      const area = ((q.topics as unknown as { slug: string } | null)?.slug ?? "quant-").split("-")[0];
      const total = (q.questions as unknown[]).length;
      const acc = Math.max(0.1, Math.min(1, s.skill + (bias[area] ?? 0) + (rnd() - 0.5) * 0.25 + 0.1));
      rows.push({ user_id: id, quiz_id: q.id, score: Math.round(acc * total), total,
        time_taken_s: Math.round(q.time_limit_s * (0.35 + (1 - s.skill) * 0.4 + rnd() * 0.15)),
        created_at: new Date(Date.now() - d * 86400000 - Math.floor(rnd() * 8 * 3600000)).toISOString() });
    }
  }
  if (rows.length) ok(await sb.from("quiz_attempts").insert(rows), "quiz_attempts");
}

for (const name of interviewers) {
  const id = await ensureUser(name, `${slug(name.split(" ")[0])}@placeprep.demo`);
  ok(await sb.from("profiles").update({ role: "interviewer", interviewer_status: "approved", college: "Industry", branch: "SDE" }).eq("id", id).select("id"), "interviewer");
}
// ---- interviews (P4): completed (scored + rated), scheduled and open requests
const ivIds = ok(await sb.from("profiles").select("id, full_name").eq("role", "interviewer"), "interviewers").map((p) => p.id as string);
await sb.from("interview_requests").delete().in("student_id", ids); // cascades to interview_scores
await sb.from("notifications").delete().in("user_id", ids);
const TYPES = ["dsa", "hr", "system_design", "core_cs"];
const TOPICS: Record<string, string[]> = { dsa: ["Arrays", "DP", "Trees"], hr: ["Introduction", "Projects"], system_design: ["URL shortener", "Caching"], core_cs: ["OS", "DBMS"] };
const RUB = ["problem_solving", "communication", "code_quality", "technical_depth", "confidence"];
const tmpl = ok(await sb.from("question_templates").select("type, question"), "templates");
for (const [si, s] of students.entries()) {
  const id = ids[si];
  const doneN = Math.floor(rnd() * 3) + (s.skill > 0.6 ? 1 : 0); // 0-3 completed, spread over the last 2 weeks (older first, so trends show progress)
  for (let k = 0; k < doneN; k++) {
    const type = pick(TYPES), when = new Date(Date.now() - (12 - k * 4 - Math.floor(rnd() * 3)) * 86400000);
    const r = ok(await sb.from("interview_requests").insert({ student_id: id, interviewer_id: pick(ivIds), type, topics: TOPICS[type], preferred_slots: "Evenings", status: "completed",
      scheduled_at: when.toISOString(), meet_link: "https://meet.google.com/demo-demo-demo", created_at: new Date(when.getTime() - 2 * 86400000).toISOString() }).select("id").single(), "interview");
    const rubric = Object.fromEntries(RUB.map((key) => [key, Math.max(1, Math.min(5, Math.round(1 + s.skill * 3 + k * 0.4 + (rnd() - 0.4) * 1.6)))]));
    ok(await sb.from("interview_scores").insert({ request_id: r.id, rubric, questions: tmpl.filter((t) => t.type === type).slice(0, 3).map((t) => t.question),
      notes: pick(["Good approach, work on edge cases.", "Clear communication; needs deeper complexity analysis.", "Solid fundamentals. Practice more mediums.", "Confident delivery, review OS basics."]),
      student_rating: rnd() < 0.7 ? 3 + Math.floor(rnd() * 3) : null }), "score");
  }
}
// a few scheduled and open requests so the board and "upcoming" views are not empty
for (const [si, kind] of [[2, "scheduled"], [4, "scheduled"], [0, "open"], [3, "open"], [5, "open"], [6, "open"]] as const) {
  const type = pick(TYPES);
  ok(await sb.from("interview_requests").insert({ student_id: ids[si], type, topics: TOPICS[type], preferred_slots: pick(["Weekdays after 6 pm", "Weekend mornings", "Any evening this week"]),
    ...(kind === "scheduled" ? { status: "scheduled", interviewer_id: pick(ivIds), scheduled_at: new Date(Date.now() + 2 * 86400000).toISOString(), meet_link: "https://meet.google.com/demo-demo-demo" } : {}) }), "request");
}

// ---- goals, planner, projects (P5)
await sb.from("goals").delete().in("user_id", ids);
await sb.from("planner_tasks").delete().in("user_id", ids);
await sb.from("projects").delete().in("user_id", ids); // cascades to milestones
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();
const inDays = (n: number) => new Date(Date.now() + n * 86400000).toLocaleDateString("en-CA");
const arrays = topics.find((t) => t.slug === "arrays")!.id;
const PROJECTS = [
  { title: "Campus Placement Tracker", description: "Full-stack web app to track placement drives.", tech_stack: ["React", "Node.js", "MongoDB"], status: "completed" },
  { title: "Expense Splitter", description: "Split group expenses and settle up.", tech_stack: ["Next.js", "Supabase", "Tailwind"], status: "active" },
  { title: "Chess Engine", description: "Minimax with alpha-beta pruning.", tech_stack: ["C++", "Python"], status: "active" },
  { title: "Smart Attendance", description: "Face recognition attendance system.", tech_stack: ["Python", "OpenCV", "Flask"], status: "idea" },
  { title: "Portfolio Website", description: "Personal portfolio with blog.", tech_stack: ["HTML", "CSS", "JavaScript"], status: "completed" },
];
for (const [si, s] of students.entries()) {
  const id = ids[si];
  ok(await sb.from("goals").insert([
    { user_id: id, kind: "target", title: `Solve ${8 + Math.round(s.skill * 12)} problems`, metric: "problems_solved", target_value: 8 + Math.round(s.skill * 12), done: false, due_date: inDays(4), created_at: daysAgo(10) },
    { user_id: id, kind: "target", title: "Practice Arrays", metric: "problems_solved", topic_id: arrays, target_value: 4, done: false, due_date: inDays(6), created_at: daysAgo(12) },
    { user_id: id, kind: "target", title: "Reach 80% in aptitude quizzes", metric: "quiz_accuracy", target_value: 80, done: false, due_date: inDays(9), created_at: daysAgo(12) },
    { user_id: id, kind: "target", title: "Complete 2 mock interviews", metric: "interviews_done", target_value: 2, done: false, due_date: inDays(10), created_at: daysAgo(13) },
    { user_id: id, kind: "todo", title: "Update resume", done: rnd() < 0.5, due_date: inDays(3) },
    { user_id: id, kind: "todo", title: "Register on the campus placement portal", done: rnd() < 0.5 },
  ]), "goals");
  const today = new Date().toLocaleDateString("en-CA");
  ok(await sb.from("planner_tasks").insert([
    { user_id: id, date: today, title: "Solve 2 problems (goal: Practice Arrays)", done: rnd() < 0.6 },
    { user_id: id, date: today, title: "Take an aptitude quiz aiming for 80%+", done: rnd() < 0.4 },
    { user_id: id, date: today, title: "Revise DP notes", done: false },
  ]), "planner");
  for (let k = 0; k < 1 + (si % 2); k++) {
    const pr = PROJECTS[(si + k * 2) % PROJECTS.length];
    const created = ok(await sb.from("projects").insert({ user_id: id, ...pr, github_url: `https://github.com/${slug(s.name)}/${slug(pr.title)}` }).select("id").single(), "project");
    ok(await sb.from("project_milestones").insert(["Design & plan", "Core features", "Testing", "Deploy"].map((title, i) => ({ project_id: created.id, title, done: pr.status === "completed" || i < (pr.status === "idea" ? 0 : 1 + (si % 3)), due: inDays(i * 5 - 5) }))), "milestones");
  }
}

// demo admin login for the live demo: admin@placeprep.demo
const adminId = await ensureUser("Demo Admin", "admin@placeprep.demo");
ok(await sb.from("profiles").update({ role: "admin", interviewer_status: "approved" }).eq("id", adminId).select("id"), "demo admin");

// one pending interviewer application so the admin approval screen has something to approve
ok(await sb.from("profiles").update({ interviewer_status: "pending" }).eq("id", ids[2]).select("id"), "pending applicant");

console.log(`seeded ${students.length} students (+${interviewers.length} interviewers); password for all demo accounts: ${DEMO_PASSWORD}`);
