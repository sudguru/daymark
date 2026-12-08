import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import {
  ArrowDownWideNarrow,
  ArrowUpRight,
  Check,
  Circle,
  ListTodo,
  Plus,
  Search,
  Sparkles,
} from "lucide-react";
import { z } from "zod";
import { RouteError } from "../components/RouteStates";
import { createTodo, getTodos, type TodoFilter, type TodoSort } from "../data/todos";

const searchSchema = z.object({
  q: z.string().catch("").default(""),
  status: z.enum(["all", "active", "completed"]).catch("all").default("all"),
  sort: z.enum(["newest", "oldest"]).catch("newest").default("newest"),
});

export type TodoSearch = z.infer<typeof searchSchema>;

export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({
    q: search.q.trim().toLocaleLowerCase(),
    status: search.status,
    sort: search.sort,
  }),
  loader: ({ deps }) => {
    const matchingTodos = getTodos().filter((todo) =>
      todo.title.toLocaleLowerCase().includes(deps.q),
    );
    const todos = matchingTodos.filter((todo) => {
      const matchesStatus =
        deps.status === "all" ||
        (deps.status === "active" && !todo.completed) ||
        (deps.status === "completed" && todo.completed);
      return matchesStatus;
    });

    const direction = deps.sort === "newest" ? -1 : 1;
    return {
      todos: todos.sort((a, b) => direction * a.createdAt.localeCompare(b.createdAt)),
      totalCount: matchingTodos.length,
      remainingCount: matchingTodos.filter((todo) => !todo.completed).length,
    };
  },
  pendingComponent: () => (
    <div className="route-pending" role="status">Loading your list…</div>
  ),
  errorComponent: RouteError,
  component: TodoListPage,
});

export const statusOptions: { label: string; value: TodoFilter }[] = [
  { label: "Everything", value: "all" },
  { label: "To do", value: "active" },
  { label: "Done", value: "completed" },
];

export const sortOptions: { label: string; value: TodoSort }[] = [
  { label: "Newest first", value: "newest" },
  { label: "Oldest first", value: "oldest" },
];

function TodoListPage() {
  const { todos, totalCount, remainingCount } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const router = useRouter();
  const [draft, setDraft] = useState("");

  const updateSearch = (changes: Partial<typeof search>) =>
    navigate({
      search: (previous) => ({ ...previous, ...changes }),
      replace: true,
    });

  function addTodo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = draft.trim();
    if (!title) return;
    createTodo(title);
    setDraft("");
    void router.invalidate();
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <Link to="/" search={search} className="brand" aria-label="Daymark home">
          <span className="brand-mark"><Check size={17} strokeWidth={2.5} /></span>
          <span>daymark</span>
        </Link>
        <span className="topbar-note">A little more intentional</span>
      </header>

      <section className="hero">
        <div className="eyebrow"><Sparkles size={14} /> YOUR SPACE, YOUR PACE</div>
        <h1>Make room for<br /><em>what matters.</em></h1>
        <p>A softer place to keep your thoughts, plans, and little promises to yourself.</p>
      </section>

      <section className="todo-panel" aria-label="Your tasks">
        <div className="panel-heading">
          <div>
            <div className="panel-title-row">
              <ListTodo size={19} strokeWidth={1.8} />
              <h2>Your list</h2>
            </div>
            <p className="panel-subtitle">
              {remainingCount === 0
                ? "You’re all caught up. Take a breath."
                : `${remainingCount} ${remainingCount === 1 ? "thing" : "things"} still to do`}
            </p>
          </div>
          <span className="task-count">{todos.length.toString().padStart(2, "0")}</span>
        </div>

        <form className="add-form" onSubmit={addTodo}>
          <Plus size={19} aria-hidden="true" />
          <input
            aria-label="Add a task"
            placeholder="Add something to your list…"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={140}
          />
          <button type="submit" className="add-button" disabled={!draft.trim()}>
            Add <span className="add-button-arrow">↗</span>
          </button>
        </form>

        <div className="list-tools">
          <label className="search-field">
            <Search size={16} aria-hidden="true" />
            <input
              aria-label="Search tasks"
              placeholder="Find a task"
              value={search.q}
              onChange={(event) => void updateSearch({ q: event.target.value })}
            />
            {search.q && (
              <button
                type="button"
                className="clear-search"
                onClick={() => void updateSearch({ q: "" })}
                aria-label="Clear search"
              >×</button>
            )}
          </label>
          <label className="sort-field">
            <ArrowDownWideNarrow size={15} aria-hidden="true" />
            <select
              aria-label="Sort tasks"
              value={search.sort}
              onChange={(event) => {
                const selected = sortOptions.find((option) => option.value === event.target.value);
                if (selected) void updateSearch({ sort: selected.value });
              }}
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
        </div>

        <nav className="filter-tabs" aria-label="Filter tasks">
          {statusOptions.map((option) => (
            <Link
              key={option.value}
              to="/"
              search={{ ...search, status: option.value }}
              replace
              className={`filter-tab${search.status === option.value ? " is-active" : ""}`}
              aria-current={search.status === option.value ? "page" : undefined}
            >
              {option.label}
              {option.value === "all" && <span>{totalCount}</span>}
            </Link>
          ))}
        </nav>

        {todos.length > 0 ? (
          <ul className="todo-list">
            {todos.map((todo, index) => (
              <li className="todo-row" key={todo.id} style={{ animationDelay: `${index * 45}ms` }}>
                <span className={`todo-status${todo.completed ? " is-complete" : ""}`}>
                  {todo.completed
                    ? <Check size={13} strokeWidth={2.5} />
                    : <Circle size={17} strokeWidth={1.5} />}
                </span>
                <Link
                  to="/todos/$todoId"
                  params={{ todoId: todo.id }}
                  className={`todo-link${todo.completed ? " is-complete" : ""}`}
                >
                  <span>{todo.title}</span>
                  <ArrowUpRight size={15} className="todo-open-icon" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-state">
            <span className="empty-icon"><Search size={18} /></span>
            <h3>{search.q ? "Nothing found just yet" : "A clean slate"}</h3>
            <p>{search.q ? "Try another search, or clear the filter." : "Add a task above whenever you’re ready."}</p>
            {search.q && (
              <button className="text-button" onClick={() => void updateSearch({ q: "" })}>
                Clear search
              </button>
            )}
          </div>
        )}

        <div className="panel-footer">
          <span><span className="footer-dot" /> Saved in this browser</span>
          <span>Small steps count.</span>
        </div>
      </section>

      <footer className="page-footer">One thing at a time <span>·</span> You’re doing fine</footer>
    </main>
  );
}
