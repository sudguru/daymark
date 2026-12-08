import { createClient } from "../lib/supabase/client";

export type ProjectType = "income" | "expense";
export type TaskStatus = "Pending" | "WIP" | "Completed";

export type Project = {
  id: string;
  name: string;
  created_at: string;
  user_id: string;
  p_type: ProjectType;
  budget_amount: number;
  actual_amount: number;
  start_date: string | null;
  end_date: string | null;
  actual_end_date: string | null;
};

export type ProjectSummary = Project & {
  taskCounts: Record<TaskStatus, number>;
};

export type PublicProject = {
  project: Omit<Project, "user_id">;
  tasks: ProjectTask[];
};

export type ProjectTask = {
  id: string;
  project_id: string;
  title: string;
  status: TaskStatus;
  created_at: string;
  sort_order: number;
  task_amount: number;
  start_date: string | null;
  end_date: string | null;
  task_detail: string;
  task_notes: string;
  tags: string[];
  group_tag: string | null;
};

export type TaskInput = {
  title: string;
  sort_order: number;
  task_amount: number;
  start_date: string | null;
  end_date: string | null;
  task_detail: string;
  task_notes: string;
  tags: string[];
  group_tag: string | null;
};

export type DashboardTask = Pick<
  ProjectTask,
  "id" | "project_id" | "title" | "status" | "sort_order" | "task_amount" | "task_detail" | "task_notes" | "tags" | "group_tag"
> & {
  project: Pick<Project, "id" | "name">;
};

export async function getProjects(): Promise<Project[]> {
  const { data, error } = await createClient()
    .from("projects")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getProjectSummaries(): Promise<ProjectSummary[]> {
  const projects = await getProjects();
  if (projects.length === 0) return [];

  const counts = new Map<string, Record<TaskStatus, number>>(
    projects.map((project) => [project.id, { Pending: 0, WIP: 0, Completed: 0 }]),
  );
  const pageSize = 1000;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await createClient()
      .from("tasks")
      .select("project_id, status")
      .order("project_id", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error) throw error;

    data.forEach((task: { project_id: string; status: TaskStatus }) => {
      const taskCounts = counts.get(task.project_id);
      if (taskCounts) taskCounts[task.status] += 1;
    });
    if (data.length < pageSize) break;
  }

  return projects.map((project) => ({
    ...project,
    taskCounts: counts.get(project.id) ?? { Pending: 0, WIP: 0, Completed: 0 },
  }));
}

export async function getProject(id: string): Promise<Project | null> {
  const { data, error } = await createClient()
    .from("projects")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getPublicProject(id: string): Promise<PublicProject | null> {
  const { data, error } = await createClient().rpc("get_public_project", {
    p_project_id: id,
  });
  if (error) throw error;
  return data as PublicProject | null;
}

export async function getProjectTasks(projectId: string): Promise<ProjectTask[]> {
  const { data, error } = await createClient()
    .from("tasks")
    .select("*")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;
  return data;
}

export async function getOpenProjectTasks(): Promise<DashboardTask[]> {
  const tasks: DashboardTask[] = [];
  const pageSize = 1000;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await createClient()
      .from("tasks")
      .select("id, project_id, title, status, sort_order, task_amount, task_detail, task_notes, tags, group_tag, project:projects!inner(id, name)")
      .in("status", ["Pending", "WIP"])
      .order("status", { ascending: true })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    tasks.push(...data.map((task: DashboardTask) => task));
    if (data.length < pageSize) return tasks;
  }
}

export async function getTaskGroups(): Promise<string[]> {
  const taskGroups: string[] = [];
  const pageSize = 1000;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await createClient()
      .from("task_groups")
      .select("name")
      .order("name", { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error?.code === "PGRST205") {
      throw new Error(
        "Supabase cannot find public.task_groups. Run 20261208170600_create_shared_task_groups.sql in this project. If it has already been applied, refresh the Supabase API schema cache and reload this page.",
      );
    }
    if (error) throw error;
    taskGroups.push(...data.map((group: { name: string }) => group.name));
    if (data.length < pageSize) return taskGroups;
  }
}

export async function createProject(input: {
  name: string;
  p_type: ProjectType;
  budget_amount: number;
  actual_amount: number;
  start_date: string | null;
  end_date: string | null;
  actual_end_date: string | null;
}): Promise<void> {
  const supabase = createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error("Your session has expired. Please sign in again.");

  const { error } = await supabase.from("projects").insert({ ...input, user_id: user.id });
  if (error) throw error;
}

export async function updateProject(
  id: string,
  input: Pick<Project, "name" | "p_type" | "budget_amount" | "actual_amount" | "start_date" | "end_date" | "actual_end_date">,
): Promise<void> {
  const { error } = await createClient().from("projects").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteProject(id: string): Promise<void> {
  const { error } = await createClient().from("projects").delete().eq("id", id);
  if (error) throw error;
}

async function saveTaskGroup(groupTag: string | null): Promise<void> {
  if (!groupTag) return;
  const supabase = createClient();
  const { error } = await supabase
    .from("task_groups")
    .upsert({ name: groupTag }, { onConflict: "name", ignoreDuplicates: true });
  if (error) throw error;
}

export async function createTask(projectId: string, input: TaskInput): Promise<void> {
  await saveTaskGroup(input.group_tag);
  const { error } = await createClient()
    .from("tasks")
    .insert({ ...input, status: input.start_date ? "WIP" : "Pending", project_id: projectId });
  if (error) throw error;
}

export async function updateTask(id: string, input: TaskInput): Promise<void> {
  await saveTaskGroup(input.group_tag);
  const { error } = await createClient().from("tasks").update(input).eq("id", id);
  if (error) throw error;
}

export async function updateTaskStatus(id: string, status: TaskStatus): Promise<void> {
  const { error } = await createClient().from("tasks").update({ status }).eq("id", id);
  if (error) throw error;
}

export async function updateTaskSortOrders(
  projectId: string,
  orderedTaskIds: string[],
): Promise<void> {
  const updates = await Promise.all(
    orderedTaskIds.map((id, sort_order) =>
      createClient()
        .from("tasks")
        .update({ sort_order })
        .eq("id", id)
        .eq("project_id", projectId),
    ),
  );
  const failedUpdate = updates.find((result) => result.error);
  if (failedUpdate?.error) throw failedUpdate.error;
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await createClient().from("tasks").delete().eq("id", id);
  if (error) throw error;
}
