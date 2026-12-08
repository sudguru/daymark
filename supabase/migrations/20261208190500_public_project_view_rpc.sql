create or replace function public.get_public_project(p_project_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'project', jsonb_build_object(
      'id', p.id,
      'name', p.name,
      'created_at', p.created_at,
      'p_type', p.p_type,
      'budget_amount', p.budget_amount,
      'actual_amount', p.actual_amount,
      'start_date', p.start_date,
      'end_date', p.end_date,
      'actual_end_date', p.actual_end_date
    ),
    'tasks', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', t.id,
            'project_id', t.project_id,
            'title', t.title,
            'status', t.status,
            'created_at', t.created_at,
            'sort_order', t.sort_order,
            'task_amount', t.task_amount,
            'start_date', t.start_date,
            'end_date', t.end_date,
            'task_detail', t.task_detail,
            'task_notes', t.task_notes,
            'tags', t.tags,
            'group_tag', t.group_tag
          )
          order by t.sort_order, t.created_at, t.id
        )
        from public.tasks as t
        where t.project_id = p.id
      ),
      '[]'::jsonb
    )
  )
  from public.projects as p
  where p.id = p_project_id;
$$;

revoke all on function public.get_public_project(uuid) from public;
grant execute on function public.get_public_project(uuid) to anon, authenticated;
