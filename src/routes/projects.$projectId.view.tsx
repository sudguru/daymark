import { createFileRoute, notFound } from "@tanstack/react-router";
import { CalendarDays, CircleDollarSign, FolderKanban } from "lucide-react";
import { MarkdownContent } from "../components/MarkdownContent";
import { getPublicProject, type PublicProject, type TaskStatus } from "../data/projects";

export const Route = createFileRoute("/projects/$projectId/view")({
  loader: async ({ params }) => {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(params.projectId)) {
      throw notFound();
    }

    const sharedProject = await getPublicProject(params.projectId);
    if (!sharedProject) throw notFound();
    return sharedProject;
  },
  component: PublicProjectPage,
  notFoundComponent: PublicProjectNotFound,
});

const taskStatuses: TaskStatus[] = ["Pending", "WIP", "Completed"];

function PublicProjectPage() {
  const { project, tasks } = Route.useLoaderData() as PublicProject;
  const taskCounts = tasks.reduce<Record<TaskStatus, number>>(
    (counts, task) => {
      counts[task.status] += 1;
      return counts;
    },
    { Pending: 0, WIP: 0, Completed: 0 },
  );

  return (
    <main className="app-shell public-project-shell">
      <header className="public-project-topbar">
        <div className="brand">
          <span className="brand-mark"><FolderKanban size={16} aria-hidden="true" /></span>
          Project Workspace
        </div>
        <span className="public-project-badge">Shared project</span>
      </header>

      <section className="public-project-heading">
        <div className={`project-type-badge ${project.p_type}`}>
          <CircleDollarSign size={14} aria-hidden="true" />
          {project.p_type} project
        </div>
        <h1>{project.name}</h1>
        <div className="public-project-dates">
          {project.start_date && <span><CalendarDays size={14} /> Starts {formatDate(project.start_date)}</span>}
          {project.end_date && <span><CalendarDays size={14} /> Target end {formatDate(project.end_date)}</span>}
          {project.actual_end_date && <span><CalendarDays size={14} /> Completed {formatDate(project.actual_end_date)}</span>}
        </div>
      </section>

      <section className="public-project-summary" aria-label="Project summary">
        <div className="public-project-summary-card">
          <span>Budget</span>
          <strong>{formatAmount(project.budget_amount)}</strong>
        </div>
        <div className="public-project-summary-card">
          <span>Actual</span>
          <strong>{formatAmount(project.actual_amount)}</strong>
        </div>
        {taskStatuses.map((status) => (
          <div className="public-project-summary-card" key={status}>
            <span>{status} Tasks</span>
            <strong>{taskCounts[status]}</strong>
          </div>
        ))}
      </section>

      <section className="public-project-tasks" aria-labelledby="public-tasks-heading">
        <div className="public-project-section-heading">
          <div>
            <p className="eyebrow">PROJECT OVERVIEW</p>
            <h2 id="public-tasks-heading">Tasks & History</h2>
          </div>
          <span>{tasks.length} {tasks.length === 1 ? "task" : "tasks"}</span>
        </div>
        {tasks.length ? (
          <div className="public-task-list">
            {tasks.map((task) => (
              <article className="public-task-card" key={task.id}>
                <header className="public-task-heading">
                  <div>
                    <h3>{task.title}</h3>
                    {(task.start_date || task.end_date) && (
                      <p className="public-task-dates">
                        {task.start_date && <span>Start: {formatDate(task.start_date)}</span>}
                        {task.end_date && <span>End: {formatDate(task.end_date)}</span>}
                      </p>
                    )}
                  </div>
                  <div className="public-task-meta">
                    <span className={`public-task-status status-${task.status.toLocaleLowerCase()}`}>{task.status}</span>
                    <span className="public-task-amount">{formatAmount(task.task_amount)}</span>
                  </div>
                </header>
                {task.task_detail && (
                  <section className="public-task-content">
                    <h4>Description</h4>
                    <MarkdownContent source={task.task_detail} />
                  </section>
                )}
                {task.task_notes && (
                  <section className="public-task-content public-task-notes">
                    <h4>Notes</h4>
                    <MarkdownContent source={task.task_notes} />
                  </section>
                )}
                {(task.group_tag || task.tags.length > 0) && (
                  <div className="task-tags">
                    {task.group_tag && <span className="task-tag task-group-tag">{task.group_tag}</span>}
                    {task.tags.map((tag) => <span className="task-tag" key={tag}>{tag}</span>)}
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <p className="public-project-empty">There are no tasks in this project yet.</p>
        )}
      </section>

      <footer className="public-project-footer">
        Shared project · Updated with the latest project information
      </footer>
    </main>
  );
}

function PublicProjectNotFound() {
  return (
    <main className="app-shell public-project-shell">
      <section className="public-project-not-found">
        <h1>Project not found</h1>
        <p>This shared project may have been removed or the link may be incorrect.</p>
      </section>
    </main>
  );
}

function formatAmount(amount: number) {
  return Number(amount).toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" })
    .format(new Date(`${date}T00:00:00Z`));
}
