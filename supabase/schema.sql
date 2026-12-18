-- Paste into Supabase SQL editor. Safe to re-run on an empty project.
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text, college text, branch text, year int, cgpa numeric(4,2),
  target_roles text[] default '{}', target_companies text[] default '{}',
  resume_url text, github_url text, linkedin_url text,
  role text not null default 'student' check (role in ('student','interviewer','admin')),
  interviewer_status text not null default 'none' check (interviewer_status in ('none','pending','approved','revoked')),
  created_at timestamptz default now()
);
create table topics (id serial primary key, slug text unique not null, name text not null, area text not null check (area in ('dsa','aptitude')), sort int default 0);
create table problems (
  id serial primary key, slug text unique not null, title text not null,
  difficulty text not null check (difficulty in ('easy','medium','hard')),
  topic_id int references topics, roadmap_step int default 0,
  statement_md text, sample_input text, sample_output text, starter_code jsonb default '{}'
);
create table problem_tests (id serial primary key, problem_id int references problems on delete cascade, input text not null, expected_output text not null);
create table submissions (
  id bigserial primary key, user_id uuid references profiles on delete cascade, problem_id int references problems,
  language text, code text, status text check (status in ('accepted','wrong','error','tle')), created_at timestamptz default now()
);
create table manual_solves (
  id bigserial primary key, user_id uuid references profiles on delete cascade, title text not null, url text, platform text,
  topic_id int references topics, difficulty text check (difficulty in ('easy','medium','hard')), solved_at timestamptz default now()
);
create table quizzes (
  id serial primary key, topic_id int references topics, kind text default 'practice' check (kind in ('practice','mock')),
  title text, time_limit_s int default 600,
  questions jsonb not null,   -- [{q, options[]}]  no answers
  answer_key jsonb not null   -- [index,...] server only
);
create table quiz_attempts (
  id bigserial primary key, user_id uuid references profiles on delete cascade, quiz_id int references quizzes,
  score int, total int, time_taken_s int, created_at timestamptz default now()
);
create table interview_requests (
  id bigserial primary key, student_id uuid references profiles on delete cascade,
  type text check (type in ('dsa','hr','system_design','core_cs')), topics text[] default '{}', preferred_slots text,
  status text not null default 'open' check (status in ('open','scheduled','completed','cancelled')),
  interviewer_id uuid references profiles, scheduled_at timestamptz, meet_link text, created_at timestamptz default now()
);
create table interview_scores (
  request_id bigint primary key references interview_requests on delete cascade,
  rubric jsonb, questions jsonb, notes text, student_rating int check (student_rating between 1 and 5), created_at timestamptz default now()
);
create table question_templates (id serial primary key, type text, question text not null);
create table projects (
  id bigserial primary key, user_id uuid references profiles on delete cascade, title text not null, description text,
  tech_stack text[] default '{}', github_url text, status text default 'active', created_at timestamptz default now()
);
create table project_milestones (id bigserial primary key, project_id bigint references projects on delete cascade, title text not null, done boolean default false, due date);
create table goals (
  id bigserial primary key, user_id uuid references profiles on delete cascade, kind text default 'target' check (kind in ('target','todo')),
  title text not null, metric text check (metric in ('problems_solved','quiz_accuracy','interviews_done')),
  topic_id int references topics, target_value numeric, due_date date, done boolean default false, status text check (status in ('todo','doing','done')), priority text default 'medium' check (priority in ('low','medium','high')), created_at timestamptz default now()
);
create table planner_tasks (id bigserial primary key, user_id uuid references profiles on delete cascade, date date not null, title text not null, goal_id bigint references goals on delete set null, done boolean default false);
create table notifications (id bigserial primary key, user_id uuid references profiles on delete cascade, title text, body text, link text, read boolean default false, created_at timestamptz default now());

-- helpers (security definer: avoid RLS recursion on profiles)
create function is_admin() returns boolean language sql security definer stable set search_path = public as
  $$ select exists (select 1 from profiles where id = auth.uid() and role = 'admin') $$;
create function is_interviewer() returns boolean language sql security definer stable set search_path = public as
  $$ select exists (select 1 from profiles where id = auth.uid() and interviewer_status = 'approved') $$;

-- profile row on sign-up
create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email,'@',1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- RLS
do $$ declare t text; begin
  for t in select unnest(array['profiles','topics','problems','problem_tests','submissions','manual_solves','quizzes','quiz_attempts','interview_requests','interview_scores','question_templates','projects','project_milestones','goals','planner_tasks','notifications'])
  loop execute format('alter table %I enable row level security', t); end loop;
end $$;

-- profiles: own row (+admin all, +interviewers read). role/status are NOT user-updatable (column grants).
create policy profiles_select on profiles for select using (id = auth.uid() or is_admin() or is_interviewer());
create policy profiles_update on profiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on profiles from authenticated, anon;
grant update (full_name,college,branch,year,cgpa,target_roles,target_companies,resume_url,github_url,linkedin_url) on profiles to authenticated;

-- public content (read-only for signed-in users); problem_tests has NO policy => server/service role only
create policy topics_read on topics for select to authenticated using (true);
create policy problems_read on problems for select to authenticated using (true);
create policy templates_read on question_templates for select to authenticated using (true);
create policy quizzes_read on quizzes for select to authenticated using (true);
revoke select on quizzes from authenticated, anon;
grant select (id, topic_id, kind, title, time_limit_s, questions) on quizzes to authenticated;

-- own-row tables (reads; writes for submissions/quiz_attempts happen in server routes via service role)
create policy own_read_sub on submissions for select using (user_id = auth.uid() or is_admin());
create policy own_read_qa on quiz_attempts for select using (user_id = auth.uid() or is_admin());
create policy own_manual on manual_solves for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid());
create policy own_projects on projects for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid());
create policy own_milestones on project_milestones for all
  using (exists (select 1 from projects p where p.id = project_id and (p.user_id = auth.uid() or is_admin())))
  with check (exists (select 1 from projects p where p.id = project_id and p.user_id = auth.uid()));
create policy own_goals on goals for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid());
create policy own_planner on planner_tasks for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid());
create policy own_notif on notifications for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- interviews
create policy ir_select on interview_requests for select using (
  student_id = auth.uid() or interviewer_id = auth.uid() or is_admin() or (is_interviewer() and status = 'open'));
create policy ir_insert on interview_requests for insert with check (student_id = auth.uid());
create policy ir_update_student on interview_requests for update using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy ir_update_interviewer on interview_requests for update
  using (is_interviewer() and (status = 'open' or interviewer_id = auth.uid())) with check (is_interviewer() and interviewer_id = auth.uid());
create policy is_select on interview_scores for select using (exists (select 1 from interview_requests r where r.id = request_id and (r.student_id = auth.uid() or r.interviewer_id = auth.uid() or is_admin())));
create policy is_write on interview_scores for all
  using (exists (select 1 from interview_requests r where r.id = request_id and r.interviewer_id = auth.uid()))
  with check (exists (select 1 from interview_requests r where r.id = request_id and r.interviewer_id = auth.uid()));
-- student_rating is written by a server action (service role)
