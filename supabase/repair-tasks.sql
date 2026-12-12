begin;

create table if not exists public.repair_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 160),
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists repair_tasks_owner_date
  on public.repair_tasks (user_id, created_at desc, id);

alter table public.repair_tasks enable row level security;
revoke all on public.repair_tasks from anon;
grant select, insert, update, delete on public.repair_tasks to authenticated;

drop policy if exists "Manage own repair tasks" on public.repair_tasks;
create policy "Manage own repair tasks" on public.repair_tasks
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

notify pgrst, 'reload schema';
commit;
