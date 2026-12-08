import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { lazy, Suspense, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2, Clock3, GripVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { AppHeader } from "../components/AppHeader";
import { MarkdownContent } from "../components/MarkdownContent";
import type { TaskEditorValues } from "../components/TaskEditorDialog";
import {
  createTask,
  deleteProject,
  deleteTask,
  getProject,
  getProjectTasks,
  getTaskGroups,
  updateProject,
  updateTaskSortOrders,
  updateTask,
  updateTaskStatus,
  type ProjectTask,
  type ProjectType,
  type TaskStatus,
} from "../data/projects";

export const Route = createFileRoute("/projects/$projectId/")({
  loader: async ({ params }) => {
    const project = await getProject(params.projectId);
    if (!project) throw notFound();
    const [tasks, taskGroups] = await Promise.all([
      getProjectTasks(params.projectId),
      getTaskGroups(),
    ]);
    return { project, tasks, taskGroups };
  },
  component: ProjectDetailPage,
});

const taskStatuses: TaskStatus[] = ["Pending", "WIP", "Completed"];
const TaskEditorDialog = lazy(() =>
  import("../components/TaskEditorDialog").then((module) => ({ default: module.TaskEditorDialog })),
);
type TaskFilter = "All" | TaskStatus;

const taskFilters: { label: string; value: TaskFilter }[] = [
  { label: "All", value: "All" },
  { label: "Completed", value: "Completed" },
  { label: "WIP", value: "WIP" },
  { label: "Pending", value: "Pending" },
];

function ProjectDetailPage() {
  const { project, tasks, taskGroups } = Route.useLoaderData();
  const router = useRouter();
  const [name, setName] = useState(project.name);
  const [type, setType] = useState<ProjectType>(project.p_type);
  const [budget, setBudget] = useState(String(project.budget_amount));
  const [actual, setActual] = useState(String(project.actual_amount));
  const [startDate, setStartDate] = useState(project.start_date ?? "");
  const [endDate, setEndDate] = useState(project.end_date ?? "");
  const [actualEndDate, setActualEndDate] = useState(project.actual_end_date ?? "");
  const [editingTask, setEditingTask] = useState<(typeof tasks)[number] | null>(null);
  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false);
  const [orderedTasks, setOrderedTasks] = useState(tasks);
  const [taskFilter, setTaskFilter] = useState<TaskFilter>("All");
  const [isReordering, setIsReordering] = useState(false);
  const [error, setError] = useState("");
  const [taskError, setTaskError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const visibleTasks = orderedTasks.filter((task) => taskFilter === "All" || task.status === taskFilter);

  useEffect(() => {
    setOrderedTasks(tasks);
  }, [tasks]);

  async function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSaving(true);
    try {
      await updateProject(project.id, {
        name: name.trim(),
        p_type: type,
        budget_amount: Number(budget) || 0,
        actual_amount: Number(actual) || 0,
        start_date: startDate || null,
        end_date: endDate || null,
        actual_end_date: actualEndDate || null,
      });
      await router.invalidate();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The project could not be updated.");
    } finally {
      setIsSaving(false);
    }
  }

  function openTaskDialog(task: (typeof tasks)[number] | null = null) {
    setEditingTask(task);
    setTaskError("");
    setIsTaskDialogOpen(true);
  }

  async function saveTask(values: TaskEditorValues) {
    setTaskError("");
    setIsSaving(true);
    try {
      if (editingTask) {
        const index = orderedTasks.findIndex((task) => task.id === editingTask.id);
        await updateTask(editingTask.id, { ...values, sort_order: Math.max(0, index) });
      } else {
        await createTask(project.id, { ...values, sort_order: orderedTasks.length });
      }
      setIsTaskDialogOpen(false);
      await router.invalidate();
    } catch (cause) {
      setTaskError(cause instanceof Error ? cause.message : "The task could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  async function removeProject() {
    if (!window.confirm("Delete this project and all of its tasks?")) return;
    setError("");
    try {
      await deleteProject(project.id);
      await router.navigate({ to: "/projects" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The project could not be deleted.");
    }
  }

  async function changeStatus(taskId: string, status: TaskStatus) {
    setError("");
    try {
      await updateTaskStatus(taskId, status);
      await router.invalidate();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The task status could not be updated.");
    }
  }

  async function removeTask(taskId: string) {
    setError("");
    try {
      await deleteTask(taskId);
      await router.invalidate();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The task could not be deleted.");
    }
  }

  async function reorderTasks(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = visibleTasks.findIndex((task) => task.id === String(active.id));
    const newIndex = visibleTasks.findIndex((task) => task.id === String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;

    const reorderedVisible = arrayMove(visibleTasks, oldIndex, newIndex);
    const nextTasks = [...orderedTasks];
    visibleTasks.forEach((task, index) => {
      const originalIndex = orderedTasks.findIndex((item) => item.id === task.id);
      nextTasks[originalIndex] = reorderedVisible[index];
    });
    const normalizedTasks = nextTasks.map((task, index) => ({ ...task, sort_order: index }));

    setOrderedTasks(normalizedTasks);
    setError("");
    setIsReordering(true);
    try {
      await updateTaskSortOrders(project.id, normalizedTasks.map((task) => task.id));
      await router.invalidate();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The task order could not be saved.");
      await router.invalidate();
    } finally {
      setIsReordering(false);
    }
  }

  const completedCount = tasks.filter((task) => task.status === "Completed").length;

  return (
    <main className="app-shell project-detail-shell">
      <AppHeader />
      <section className="project-detail-heading">
        <div className="project-heading-row">
          <div className="eyebrow"><CheckCircle2 size={14} /> PROJECT WORKSPACE</div>
          <Link className="back-link project-back-link" to="/projects"><ArrowLeft size={16} /> All projects</Link>
        </div>
        <h1>{project.name}</h1>
        <p>{completedCount} of {tasks.length} {tasks.length === 1 ? "task" : "tasks"} completed</p>
      </section>

      <div className="project-detail-grid">
        <section className="settings-card tasks-card" aria-labelledby="tasks-heading">
          <div className="settings-title">
            <CheckCircle2 size={18} />
            <div>
              <h2 id="tasks-heading">Project tasks</h2>
              <p>Drag tasks to reorder. Choose a status filter to narrow the list.</p>
            </div>
            <button type="button" className="add-button task-add-button" onClick={() => openTaskDialog()}>
              <Plus size={16} /> Add task
            </button>
          </div>
          {error && <p className="form-error project-error" role="alert">{error}</p>}

          <nav className="task-filter-tabs" aria-label="Filter project tasks">
            {taskFilters.map(({ label, value }) => {
              const count = value === "All"
                ? orderedTasks.length
                : orderedTasks.filter((task) => task.status === value).length;
              return (
                <button
                  type="button"
                  key={value}
                  className={`task-filter-tab${taskFilter === value ? " is-active" : ""}`}
                  aria-pressed={taskFilter === value}
                  onClick={() => setTaskFilter(value)}
                >
                  {label}<span>{count}</span>
                </button>
              );
            })}
          </nav>

          {visibleTasks.length ? (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(event) => void reorderTasks(event)}>
              <SortableContext items={visibleTasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
                <ul className="project-task-list">
                  {visibleTasks.map((task) => (
                    <SortableProjectTaskRow
                      key={task.id}
                      task={task}
                      disabled={isReordering}
                      onStatusChange={(status) => void changeStatus(task.id, status)}
                      onEdit={() => openTaskDialog(task)}
                      onDelete={() => void removeTask(task.id)}
                    />
                  ))}
                </ul>
              </SortableContext>
            </DndContext>
          ) : (
            <div className="empty-state project-task-empty">
              <h3>{orderedTasks.length ? `No ${taskFilter} tasks` : "No tasks yet"}</h3>
              <p>{orderedTasks.length ? "Choose another status filter to see more tasks." : "Add the first task to this project."}</p>
              {taskFilter !== "All" && orderedTasks.length > 0 && (
                <button type="button" className="text-button" onClick={() => setTaskFilter("All")}>Show all tasks</button>
              )}
            </div>
          )}
        </section>

        <section className="settings-card project-settings-card" aria-labelledby="project-settings-heading">
          <div className="settings-title">
            <Clock3 size={18} />
            <div>
              <h2 id="project-settings-heading">Project details</h2>
              <p>Update the project type and financial targets.</p>
            </div>
          </div>
          <form className="account-form project-edit-form" onSubmit={(event) => void saveProject(event)}>
            <label>
              Name
              <input value={name} onChange={(event) => setName(event.target.value)} maxLength={200} required />
            </label>
            <label>
              Type
              <select value={type} onChange={(event) => setType(event.target.value as ProjectType)}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </label>
            <label>
              Budget amount
              <input type="number" min="0" step="0.01" value={budget} onChange={(event) => setBudget(event.target.value)} />
            </label>
            <label>
              Actual amount
              <input type="number" min="0" step="0.01" value={actual} onChange={(event) => setActual(event.target.value)} />
            </label>
            <label>
              Start date
              <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
            </label>
            <label>
              End date
              <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
            </label>
            <label>
              Actual end date
              <input type="date" value={actualEndDate} onChange={(event) => setActualEndDate(event.target.value)} />
            </label>
            <button className="primary-button" type="submit" disabled={isSaving}>{isSaving ? "Saving…" : "Save project"}</button>
            <button
              className="delete-project-button"
              type="button"
              onClick={() => void removeProject()}
              disabled={tasks.length > 0}
              title={tasks.length > 0 ? "Remove all tasks before deleting this project" : "Delete project"}
            >
              <Trash2 size={15} /> {tasks.length > 0 ? "Remove tasks before deleting" : "Delete project"}
            </button>
            {tasks.length > 0 && (
              <p className="delete-project-help">Projects with tasks cannot be deleted. Remove all tasks first.</p>
            )}
          </form>
        </section>
      </div>
      {isTaskDialogOpen && (
        <Suspense fallback={<div className="route-pending" role="status">Loading task editor…</div>}>
          <TaskEditorDialog
            open={isTaskDialogOpen}
            task={editingTask}
            groups={taskGroups}
            isSaving={isSaving}
            error={taskError}
            onClose={() => setIsTaskDialogOpen(false)}
            onSave={saveTask}
          />
        </Suspense>
      )}
      <footer className="page-footer">Created {new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(new Date(project.created_at))}</footer>
    </main>
  );
}

function SortableProjectTaskRow({
  task,
  disabled,
  onStatusChange,
  onEdit,
  onDelete,
}: {
  task: ProjectTask;
  disabled: boolean;
  onStatusChange: (status: TaskStatus) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled,
  });

  return (
    <li
      ref={setNodeRef}
      className={`project-task${isDragging ? " is-dragging" : ""}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button
        type="button"
        className="task-drag-handle"
        aria-label={`Reorder ${task.title}`}
        title="Drag to reorder"
        disabled={disabled}
        {...attributes}
        {...listeners}
      >
        <GripVertical size={17} />
      </button>
      <div
        className="project-task-main"
        onClick={(event) => {
          if (event.target instanceof HTMLElement && event.target.closest("a")) return;
          onEdit();
        }}
      >
        <div className="project-task-title">
          <strong>{task.title}</strong>
          <span>{Number(task.task_amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
        </div>
        {(task.start_date || task.end_date) && (
          <p className="task-schedule">
            {task.start_date && <span>Start: {task.start_date}</span>}
            {task.end_date && <span>End: {task.end_date}</span>}
          </p>
        )}
        <MarkdownContent source={task.task_detail} />
        {(task.group_tag || task.tags.length > 0) && (
          <div className="task-tags">
            {task.group_tag && <span className="task-tag task-group-tag">{task.group_tag}</span>}
            {task.tags.map((tag) => <span className="task-tag" key={tag}>{tag}</span>)}
          </div>
        )}
      </div>
      <div className="project-task-actions">
        <select
          className={`task-status-select status-${task.status.toLocaleLowerCase()}`}
          aria-label={`Status for ${task.title}`}
          value={task.status}
          disabled={disabled}
          onChange={(event) => onStatusChange(event.target.value as TaskStatus)}
        >
          {taskStatuses.map((status) => (
            <option key={status} value={status} disabled={status === "Pending" && Boolean(task.start_date)}>
              {status}
            </option>
          ))}
        </select>
        <div className="project-task-icon-actions">
          <button type="button" aria-label={`Edit ${task.title}`} title="Edit task" onClick={onEdit} disabled={disabled}>
            <Pencil size={15} />
          </button>
          <button type="button" aria-label={`Delete ${task.title}`} title="Delete task" onClick={onDelete} disabled={disabled}>
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </li>
  );
}
