import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CircleDollarSign,
  FolderKanban,
  Plus,
  Sparkles,
} from "lucide-react";
import { RouteError } from "../components/RouteStates";
import { AppHeader } from "../components/AppHeader";
import { createProject, getProjectSummaries, type ProjectType } from "../data/projects";

export const Route = createFileRoute("/projects/")({
  loader: () => getProjectSummaries(),
  pendingComponent: () => (
    <div className="route-pending" role="status">Loading your projects…</div>
  ),
  errorComponent: RouteError,
  component: ProjectsPage,
});

function ProjectsPage() {
  const projects = Route.useLoaderData();
  const router = useRouter();
  const [name, setName] = useState("");
  const [type, setType] = useState<ProjectType>("expense");
  const [budget, setBudget] = useState("");
  const [actual, setActual] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [actualEndDate, setActualEndDate] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function addProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSaving(true);
    try {
      await createProject({
        name: name.trim(),
        p_type: type,
        budget_amount: Number(budget) || 0,
        actual_amount: Number(actual) || 0,
        start_date: startDate || null,
        end_date: endDate || null,
        actual_end_date: actualEndDate || null,
      });
      setName("");
      setBudget("");
      setActual("");
      setStartDate("");
      setEndDate("");
      setActualEndDate("");
      await router.invalidate();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The project could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="app-shell">
      <AppHeader />

      <section className="hero">
        <div className="eyebrow"><Sparkles size={14} /> YOUR WORK, IN ONE PLACE</div>
        <h1>Plan projects.<br /><em>Make progress.</em></h1>
        <p>Keep project budgets, actuals, and task details together as the work moves forward.</p>
      </section>

      <section className="todo-panel" aria-label="Your projects">
        <div className="panel-heading">
          <div>
            <div className="panel-title-row">
              <FolderKanban size={19} strokeWidth={1.8} />
              <h2>Your projects</h2>
            </div>
            <p className="panel-subtitle">
              {projects.length === 0 ? "Start with a project and add tasks as you go." : `${projects.length} active ${projects.length === 1 ? "project" : "projects"}`}
            </p>
          </div>
          <span className="task-count">{projects.length.toString().padStart(2, "0")}</span>
        </div>

        <form className="project-form" onSubmit={(event) => void addProject(event)}>
          <label>
            Project name
            <input aria-label="Project name" placeholder="e.g. Studio renovation" value={name} onChange={(event) => setName(event.target.value)} maxLength={200} required />
          </label>
          <label>
            Type
            <select aria-label="Project type" value={type} onChange={(event) => setType(event.target.value as ProjectType)}>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </label>
          <label>
            Budget
            <input aria-label="Budget amount" type="number" min="0" step="0.01" value={budget} onChange={(event) => setBudget(event.target.value)} placeholder="0.00" />
          </label>
          <label>
            Actual
            <input aria-label="Actual amount" type="number" min="0" step="0.01" value={actual} onChange={(event) => setActual(event.target.value)} placeholder="0.00" />
          </label>
          <label>
            Start date
            <input aria-label="Project start date" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
          </label>
          <label>
            End date
            <input aria-label="Project end date" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
          </label>
          <label>
            Actual end date
            <input aria-label="Project actual end date" type="date" value={actualEndDate} onChange={(event) => setActualEndDate(event.target.value)} />
          </label>
          <button type="submit" className="add-button" disabled={!name.trim() || isSaving}>
            <Plus size={16} /> {isSaving ? "Saving…" : "Add project"}
          </button>
          {error && <p className="form-error project-form-error" role="alert">{error}</p>}
        </form>

        {projects.length ? (
          <div className="project-grid">
            {projects.map((project) => (
              <Link className="project-card" to="/projects/$projectId" params={{ projectId: project.id }} key={project.id}>
                <div className={`project-type-badge ${project.p_type}`}>
                  <CircleDollarSign size={15} /> {project.p_type}
                </div>
                <h3>{project.name}</h3>
                {(project.start_date || project.end_date || project.actual_end_date) && (
                  <div className="project-dates">
                    {project.start_date && <span>Start: {project.start_date}</span>}
                    {project.end_date && <span>End: {project.end_date}</span>}
                    {project.actual_end_date && <span>Actual end: {project.actual_end_date}</span>}
                  </div>
                )}
                <div className="project-status-summary" aria-label="Task status summary">
                  <span className="status-pending"><b>{project.taskCounts.Pending}</b> Pending</span>
                  <span className="status-wip"><b>{project.taskCounts.WIP}</b> WIP</span>
                  <span className="status-completed"><b>{project.taskCounts.Completed}</b> Completed</span>
                </div>
                <div className="project-card-amounts">
                  <span><small>Budget</small>{Number(project.budget_amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  <span><small>Actual</small>{Number(project.actual_amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                </div>
                <span className="project-open"><BriefcaseBusiness size={15} /> Open project <ArrowUpRight size={15} /></span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <span className="empty-icon"><FolderKanban size={18} /></span>
            <h3>No projects yet</h3>
            <p>Create a project above to start organizing your tasks.</p>
          </div>
        )}

        <div className="panel-footer">
          <span><span className="footer-dot" /> Synced to your account</span>
          <span>Progress, made visible.</span>
        </div>
      </section>

      <footer className="page-footer">One project at a time <span>·</span> Keep moving forward</footer>
    </main>
  );
}
