create table public.task_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(btrim(name)) > 0),
  created_at timestamptz not null default now()
);

insert into public.task_groups (name)
select distinct btrim(group_tag)
from public.tasks
where group_tag is not null
  and char_length(btrim(group_tag)) > 0
on conflict (name) do nothing;

alter table public.task_groups enable row level security;

grant select, insert on public.task_groups to authenticated;

create policy "Authenticated users can view shared task groups"
  on public.task_groups for select
  to authenticated
  using (true);

create policy "Authenticated users can add shared task groups"
  on public.task_groups for insert
  to authenticated
  with check ((select auth.uid()) is not null);
