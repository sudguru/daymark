import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Check, Circle, Clock3, Trash2 } from "lucide-react";
import { getTodo, removeTodo, setTodoCompleted } from "../data/todos";

export const Route = createFileRoute("/todos/$todoId")({
  loader: ({ params }) => {
    const todo = getTodo(params.todoId);
    if (!todo) {
      throw notFound();
    }
    return todo;
  },
  component: TodoDetailPage,
});

function TodoDetailPage() {
  const todo = Route.useLoaderData();
  const router = useRouter();

  function toggleCompleted() {
    setTodoCompleted(todo.id, !todo.completed);
    void router.invalidate();
  }

  function deleteTodo() {
    removeTodo(todo.id);
    void router.navigate({ to: "/", search: { q: "", status: "all", sort: "newest" } });
  }

  return (
    <main className="app-shell detail-shell">
      <header className="topbar">
        <Link to="/" search={{ q: "", status: "all", sort: "newest" }} className="brand" aria-label="Daymark home">
          <span className="brand-mark"><Check size={17} strokeWidth={2.5} /></span>
          <span>daymark</span>
        </Link>
        <span className="topbar-note">A little more intentional</span>
      </header>

      <section className="detail-panel">
        <Link className="back-link" to="/" search={{ q: "", status: "all", sort: "newest" }}>
          <ArrowLeft size={16} /> Back to your list
        </Link>
        <div className="detail-kicker">A NOTE TO YOURSELF</div>
        <div className="detail-task">
          <button
            className={`detail-check${todo.completed ? " is-complete" : ""}`}
            onClick={toggleCompleted}
            aria-label={todo.completed ? "Mark task as to do" : "Mark task as done"}
          >
            {todo.completed ? <Check size={20} /> : <Circle size={20} />}
          </button>
          <h1 className={todo.completed ? "is-complete" : ""}>{todo.title}</h1>
        </div>
        <div className="detail-meta">
          <Clock3 size={15} />
          Added {new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(new Date(todo.createdAt))}
        </div>
        <div className="detail-actions">
          <button className="complete-button" onClick={toggleCompleted}>
            <Check size={16} /> {todo.completed ? "Move back to to do" : "Mark as done"}
          </button>
          <button className="delete-button" onClick={deleteTodo}>
            <Trash2 size={16} /> Remove task
          </button>
        </div>
      </section>
      <footer className="page-footer">One thing at a time <span>·</span> You’re doing fine</footer>
    </main>
  );
}
