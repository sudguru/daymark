alter table public.projects
  add column start_date date,
  add column end_date date,
  add column actual_end_date date;

alter table public.tasks
  add column start_date date,
  add column end_date date;

create function public.set_task_wip_when_started()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.start_date is not null then
      new.status = 'WIP';
    end if;
  elsif new.start_date is not null
    and (new.start_date is distinct from old.start_date or new.status = 'Pending') then
    new.status = 'WIP';
  end if;

  return new;
end;
$$;

create trigger set_task_wip_when_started
  before insert or update of start_date, status on public.tasks
  for each row
  execute function public.set_task_wip_when_started();
