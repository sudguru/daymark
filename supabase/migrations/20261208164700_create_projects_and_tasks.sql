create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  created_at timestamptz not null default now(),
  user_id uuid not null references auth.users (id) on delete cascade,
  p_type text not null check (p_type in ('income', 'expense')),
  budget_amount numeric(12, 2) not null default 0 check (budget_amount >= 0),
  actual_amount numeric(12, 2) not null default 0 check (actual_amount >= 0)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  status text not null default 'Pending' check (status in ('Pending', 'WIP', 'Completed')),
  created_at timestamptz not null default now(),
  sort_order integer not null default 0,
  task_amount numeric(12, 2) not null default 0 check (task_amount >= 0),
  task_detail text not null default '',
  task_notes text not null default '',
  tags text[] not null default '{}',
  group_tag text
);

create index projects_user_id_created_at_idx
  on public.projects (user_id, created_at desc);
create index tasks_project_id_sort_order_idx
  on public.tasks (project_id, sort_order, created_at);

alter table public.projects enable row level security;
alter table public.tasks enable row level security;

grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;

create policy "Users can manage their own projects"
  on public.projects for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can manage tasks in their own projects"
  on public.tasks for all
  to authenticated
  using (
    exists (
      select 1
      from public.projects
      where projects.id = tasks.project_id
        and projects.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.projects
      where projects.id = tasks.project_id
        and projects.user_id = (select auth.uid())
    )
  );
