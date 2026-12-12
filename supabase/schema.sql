begin;

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  spent_on date not null,
  reason text not null check (char_length(trim(reason)) between 1 and 160),
  category text not null check (category in ('Servicing', 'Engine', 'Electrical', 'Tyres & wheels', 'Brakes', 'Bodywork', 'Other')),
  amount numeric(12,2) not null check (amount > 0),
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamptz not null default now()
);

create index if not exists expenses_owner_date on public.expenses (user_id, spent_on desc, id);
alter table public.expenses enable row level security;
revoke all on public.expenses from anon;
grant select, insert, update, delete on public.expenses to authenticated;

drop policy if exists "Manage own expenses" on public.expenses;
create policy "Manage own expenses" on public.expenses
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('jeep-receipts', 'jeep-receipts', false, 10485760,
  array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Read own jeep receipts" on storage.objects;
create policy "Read own jeep receipts" on storage.objects for select to authenticated
  using (bucket_id = 'jeep-receipts' and (storage.foldername(name))[1] = (select auth.uid()::text));

drop policy if exists "Upload own jeep receipts" on storage.objects;
create policy "Upload own jeep receipts" on storage.objects for insert to authenticated
  with check (bucket_id = 'jeep-receipts' and exists (
    select 1 from public.expenses e
    where e.user_id = (select auth.uid())
      and e.user_id::text = (storage.foldername(name))[1]
      and e.id::text = (storage.foldername(name))[2]
  ));

drop policy if exists "Delete own jeep receipts" on storage.objects;
create policy "Delete own jeep receipts" on storage.objects for delete to authenticated
  using (bucket_id = 'jeep-receipts' and (storage.foldername(name))[1] = (select auth.uid()::text));

create or replace function public.find_receipt_expenses(keyword text)
returns table (expense_id uuid)
language sql stable security invoker set search_path = ''
as $$
  select distinct e.id
  from public.expenses e
  join storage.objects o on (storage.foldername(o.name))[2] = e.id::text
  where e.user_id = (select auth.uid())
    and o.bucket_id = 'jeep-receipts'
    and (storage.foldername(o.name))[1] = e.user_id::text
    and strpos(lower(substr(storage.filename(o.name), 38)), lower(keyword)) > 0;
$$;
revoke all on function public.find_receipt_expenses(text) from public, anon;
grant execute on function public.find_receipt_expenses(text) to authenticated;
 
commit;
