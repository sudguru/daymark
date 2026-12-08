export type Todo = {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
};

export type TodoFilter = "all" | "active" | "completed";
export type TodoSort = "newest" | "oldest";

const storageKey = "daymark.todos";

const starterTodos: Todo[] = [
  {
    id: "plan-week",
    title: "Make a little room to plan the week",
    completed: false,
    createdAt: "2026-12-08T09:00:00.000Z",
  },
  {
    id: "walk-outside",
    title: "Take a walk without checking my phone",
    completed: false,
    createdAt: "2026-12-07T14:30:00.000Z",
  },
  {
    id: "send-note",
    title: "Send that thank-you note",
    completed: true,
    createdAt: "2026-12-06T11:15:00.000Z",
  },
];

function readTodos(): Todo[] {
  const stored = localStorage.getItem(storageKey);
  if (!stored) {
    localStorage.setItem(storageKey, JSON.stringify(starterTodos));
    return starterTodos;
  }

  const parsed: unknown = JSON.parse(stored);
  if (
    !Array.isArray(parsed) ||
    !parsed.every(
      (item) =>
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.completed === "boolean" &&
        typeof item.createdAt === "string",
    )
  ) {
    throw new Error("Your saved tasks could not be read. Clear the app data and try again.");
  }

  return parsed;
}

export function getTodos(): Todo[] {
  return readTodos();
}

export function getTodo(id: string): Todo | undefined {
  return readTodos().find((todo) => todo.id === id);
}

export function createTodo(title: string): Todo {
  const todo: Todo = {
    id: crypto.randomUUID(),
    title,
    completed: false,
    createdAt: new Date().toISOString(),
  };
  const todos = readTodos();
  localStorage.setItem(storageKey, JSON.stringify([todo, ...todos]));
  return todo;
}

export function setTodoCompleted(id: string, completed: boolean): void {
  const todos = readTodos();
  const todo = todos.find((item) => item.id === id);
  if (!todo) {
    throw new Error("This task no longer exists.");
  }
  localStorage.setItem(
    storageKey,
    JSON.stringify(todos.map((item) => item.id === id ? { ...item, completed } : item)),
  );
}

export function removeTodo(id: string): void {
  const todos = readTodos();
  localStorage.setItem(
    storageKey,
    JSON.stringify(todos.filter((todo) => todo.id !== id)),
  );
}
