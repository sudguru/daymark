import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Circle, Clock3, ListTodo, Sparkles } from "lucide-react";
import { AppHeader } from "../components/AppHeader";
import { MarkdownContent } from "../components/MarkdownContent";
import { RouteError } from "../components/RouteStates";
import { getOpenProjectTasks, type DashboardTask, type TaskStatus } from "../data/projects";

export const Route = createFileRoute("/")({
  loader: () => getOpenProjectTasks(),
  pendingComponent: () => <div className="route-pending" role="status">Loading your tasks…</div>,
  errorComponent: RouteError,
  component: TaskDashboard,
});

const taskSections: { status: TaskStatus; label: string }[] = [
  { status: "Pending", label: "Pending" },
  { status: "WIP", label: "In progress" },
];

function TaskDashboard() {
  const tasks = Route.useLoaderData();

  return (
    <main className="app-shell">
      <AppHeader />
      <section className="hero">
        <div className="eyebrow"><Sparkles size={14} /> YOUR NEXT STEPS</div>
        <h1>Keep things<br /><em>moving forward.</em></h1>
        <p>Every task still in progress, gathered from all your projects.</p>
      </section>

      <section className="todo-panel dashboard-panel" aria-label="Pending and in-progress tasks">
        <div className="panel-heading">
          <div>
            <div className="panel-title-row">
              <ListTodo size={19} strokeWidth={1.8} />
              <h2>Open tasks</h2>
            </div>
            <p className="panel-subtitle">
              {tasks.length === 0
                ? "You’re all caught up across your projects."
                : `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"} need attention`}
            </p>
          </div>
          <span className="task-count">{tasks.length.toString().padStart(2, "0")}</span>
        </div>

        {tasks.length ? (
          <div className="dashboard-task-groups">
            {taskSections.map(({ status, label }) => {
              const sectionTasks = tasks.filter((task) => task.status === status);
              return (
                <section className="dashboard-task-group" key={status} aria-label={`${label} tasks`}>
                  <div className="dashboard-group-heading">
                    <span className={`dashboard-status-dot status-${status.toLocaleLowerCase()}`} aria-hidden="true">
                      {status === "Pending" ? <Circle size={13} /> : <Clock3 size={13} />}
                    </span>
                    <h3>{label}</h3>
                    <span className="dashboard-group-count">{sectionTasks.length}</span>
                  </div>
                  {sectionTasks.length ? (
                    <ul className="dashboard-task-list">
                      {sectionTasks.map((task) => <DashboardTaskRow task={task} key={task.id} />)}
                    </ul>
                  ) : (
                    <p className="dashboard-empty-group">No {label.toLocaleLowerCase()} tasks.</p>
                  )}
                </section>
              );
            })}
          </div>
        ) : (
          <div className="empty-state dashboard-empty-state">
            <span className="empty-icon"><CheckCircle2 size={18} /></span>
            <h3>No open tasks</h3>
            <p>Pending and in-progress tasks from your projects will show here.</p>
            <Link className="text-button" to="/projects">Browse projects</Link>
          </div>
        )}

        <div className="panel-footer">
          <span><span className="footer-dot" /> Synced to your account</span>
          <Link className="dashboard-projects-link" to="/projects">View all projects</Link>
        </div>
      </section>
      <footer className="page-footer">One task at a time <span>·</span> Keep moving forward</footer>
    </main>
  );
}

function DashboardTaskRow({ task }: { task: DashboardTask }) {
  return (
    <li className="dashboard-task-row">
      <span className={`dashboard-task-marker status-${task.status.toLocaleLowerCase()}`} aria-hidden="true">
        {task.status === "Pending" ? <Circle size={16} /> : <Clock3 size={16} />}
      </span>
      <div className="dashboard-task-copy">
        <Link
          to="/projects/$projectId"
          params={{ projectId: task.project.id }}
          className="dashboard-task-title"
        >
          {task.title}
        </Link>
        <Link
          to="/projects/$projectId"
          params={{ projectId: task.project.id }}
          className="dashboard-task-project"
        >
          {task.project.name}
        </Link>
        <MarkdownContent source={task.task_detail} />
        {(task.group_tag || task.tags.length > 0) && (
          <div className="task-tags">
            {task.group_tag && <span className="task-tag task-group-tag">{task.group_tag}</span>}
            {task.tags.map((tag) => <span className="task-tag" key={`${task.id}-${tag}`}>{tag}</span>)}
          </div>
        )}
      </div>
      <span className={`dashboard-task-status status-${task.status.toLocaleLowerCase()}`}>
        {task.status === "WIP" ? "In progress" : task.status}
      </span>
    </li>
  );
}
