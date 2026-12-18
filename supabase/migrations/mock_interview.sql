-- Mock Interview (interview experiences + public interviewer feedback). Run once in the Supabase SQL editor.
-- Public (no-login) access NEVER goes through RLS: the app's server routes read/write the link + feedback tables with the service role,
-- looked up by an unguessable token. RLS below only lets the logged-in owner see their own rows.

create table if not exists interview_experiences (
  id bigserial primary key,
  user_id uuid not null references profiles on delete cascade,
  company text not null,
  role text not null,
  interview_date date not null,
  type text not null,
  round text not null,
  mode text not null check (mode in ('online','in_person','phone')),
  details text,
  created_at timestamptz default now()
);
create index if not exists interview_experiences_user on interview_experiences (user_id, interview_date desc);

create table if not exists experience_links (
  id bigserial primary key,
  experience_id bigint not null references interview_experiences on delete cascade,
  token text not null unique,                      -- 32 random bytes, base64url (cryptographically secure)
  status text not null default 'active' check (status in ('active','revoked','used')),
  created_at timestamptz default now(),
  used_at timestamptz
);
create index if not exists experience_links_exp on experience_links (experience_id);

create table if not exists experience_feedback (
  id bigserial primary key,
  link_id bigint not null unique references experience_links on delete cascade,   -- one submission per link, enforced by the database
  experience_id bigint not null references interview_experiences on delete cascade,
  ratings jsonb not null,                          -- {communication:1-5, confidence:1-5, ... overall:1-5}
  strengths text, improvements text, suggestions text, comments text,
  submitted_at timestamptz default now()
);
create index if not exists experience_feedback_exp on experience_feedback (experience_id);

create table if not exists experience_notes (
  experience_id bigint primary key references interview_experiences on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  body text not null default '',
  updated_at timestamptz default now()
);

alter table interview_experiences enable row level security;
alter table experience_links enable row level security;
alter table experience_feedback enable row level security;
alter table experience_notes enable row level security;

create policy ie_owner on interview_experiences for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy el_owner on experience_links for all
  using (exists (select 1 from interview_experiences e where e.id = experience_id and e.user_id = auth.uid()))
  with check (exists (select 1 from interview_experiences e where e.id = experience_id and e.user_id = auth.uid()));
-- feedback is written only by the server (service role) from the public link; owners can only read it
create policy ef_owner_read on experience_feedback for select
  using (exists (select 1 from interview_experiences e where e.id = experience_id and e.user_id = auth.uid()));
create policy en_owner on experience_notes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
