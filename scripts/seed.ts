// node --env-file=.env.local scripts/seed.ts   (idempotent: upserts by slug, replaces tests)
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const must = <T>(r: { data: T; error: { message: string } | null }, what: string) => {
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r.data;
};

const content = JSON.parse(readFileSync("content/problems.json", "utf8"));
const topics = must(await sb.from("topics").upsert(content.topics, { onConflict: "slug" }).select("id, slug"), "topics");
const tid = Object.fromEntries(topics.map((t) => [t.slug, t.id]));

for (const p of content.problems) {
  const { tests, topic, ...row } = p;
  const saved = must(await sb.from("problems").upsert({ ...row, topic_id: tid[topic] }, { onConflict: "slug" }).select("id").single(), p.slug);
  must(await sb.from("problem_tests").delete().eq("problem_id", saved.id), "clear tests");
  must(await sb.from("problem_tests").insert(tests.map((t: object) => ({ ...t, problem_id: saved.id }))), "tests");
}
console.log(`seeded ${topics.length} topics, ${content.problems.length} problems`);

// ---- aptitude quizzes (content/quizzes.json). No unique key on quizzes, so match by (topic, title) and update, else insert.
const apt = JSON.parse(readFileSync("content/quizzes.json", "utf8"));
const aptTopics = must(await sb.from("topics").upsert(apt.topics, { onConflict: "slug" }).select("id, slug"), "aptitude topics");
const aptId = Object.fromEntries(aptTopics.map((t) => [t.slug, t.id]));
const existing = must(await sb.from("quizzes").select("id, topic_id, title"), "quizzes");
for (const q of apt.quizzes) {
  const { topic, ...row } = q;
  const topic_id = topic ? aptId[topic] : null;
  const hit = existing.find((e) => e.title === q.title && e.topic_id === topic_id);
  if (hit) must(await sb.from("quizzes").update({ ...row, topic_id }).eq("id", hit.id), q.title);
  else must(await sb.from("quizzes").insert({ ...row, topic_id }), q.title);
}
console.log(`seeded ${aptTopics.length} aptitude topics, ${apt.quizzes.length} quizzes`);

// ---- interview question templates (replace all; nothing references them by id)
const qt = JSON.parse(readFileSync("content/questions.json", "utf8"));
must(await sb.from("question_templates").delete().gte("id", 0), "clear question_templates");
must(await sb.from("question_templates").insert(qt), "question_templates");
console.log(`seeded ${qt.length} question templates`);
