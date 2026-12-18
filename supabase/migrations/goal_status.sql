-- Kanban board for /goals. Run once in the Supabase SQL editor. The app works without it (falls back to done/not done), but "In progress" needs it.
alter table goals add column if not exists status text check (status in ('todo','doing','done'));
update goals set status = case when done then 'done' else 'todo' end where status is null;
