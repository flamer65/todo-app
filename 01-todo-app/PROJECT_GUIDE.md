# 🟢 Project 1: Full-Stack Todo App

**Tier 1** — React `useState` CRUD + Express REST API + JSON file storage

> Your Stitch design reference → [Open in Stitch](https://stitch.withgoogle.com/projects/7163452302053366820)

---

## What You'll Learn

| Concept                                        | Where    |
| ---------------------------------------------- | -------- |
| `useState` for CRUD operations                 | Frontend |
| `useRef` for input focus                       | Frontend |
| Optimistic UI updates                          | Frontend |
| Express basics (routes, middleware, `req/res`) | Backend  |
| REST API design (GET, POST, PUT, DELETE)       | Backend  |
| JSON file as simple storage                    | Backend  |
| `.env` for config                              | Both     |
| Pino for structured logging                    | Backend  |
| ESLint + Prettier                              | Both     |

---

## Project Structure (what you'll build)

```
01-todo-app/
├── web/                          # ✅ Already created (Vite + React + TS)
│   └── src/
│       ├── App.tsx               # Main app — todo list UI
│       ├── App.css               # Styles (match Stitch design)
│       ├── components/
│       │   ├── TodoItem.tsx      # Single todo row
│       │   └── AddTodo.tsx       # Input + Add button
│       └── types.ts              # Todo type definition
├── server/                       # You'll create this
│   └── src/
│       ├── index.ts              # Express server entry
│       ├── routes/
│       │   └── todos.ts          # Todo CRUD routes
│       ├── data/
│       │   └── todos.json        # JSON "database"
│       └── logger.ts             # Pino logger setup
├── .env                          # PORT, NODE_ENV
├── .eslintrc.cjs                 # Linting config
└── .prettierrc                   # Formatting config
```

---

## Step 1 — Set Up the Express Backend

### 1a. Create the server folder and init

```bash
mkdir -p server/src/routes server/src/data
cd server
bun init -y
```

### 1b. Install dependencies

```bash
bun add express pino
bun add -d @types/express typescript
```

---

### 1c. Create the Todo type

> **📝 Try first:** Create `server/src/types.ts`. A Todo should have:
>
> - `id` (string)
> - `text` (string)
> - `completed` (boolean)
> - `priority` (only "low", "medium", or "high")
> - `createdAt` (string)
>
> Export it as an interface called `Todo`.

<details>
<summary>✅ See the code</summary>

```ts
export interface Todo {
    id: string;
    text: string;
    completed: boolean;
    priority: "low" | "medium" | "high";
    createdAt: string;
}
```

</details>

---

### 1d. Create the Pino logger

> **📝 Try first:** Create `server/src/logger.ts`. Here's what it needs to do:
>
> - Import `pino`
> - Create a logger with a log level from the environment variable `LOG_LEVEL` (default to `"info"`)
> - In development (`NODE_ENV !== "production"`), use the `pino-pretty` transport for colorful output
> - In production, use `undefined` (raw JSON for log aggregators)
> - Export the logger as default
>
> **Hint:** `pino({ level: ..., transport: ... })`

<details>
<summary>✅ See the code</summary>

```ts
import pino from "pino";

const logger = pino({
    level: process.env.LOG_LEVEL || "info",
    transport:
        process.env.NODE_ENV !== "production"
            ? { target: "pino-pretty" }
            : undefined,
});

export default logger;
```

> **Why Pino over console.log?**
>
> - `console.log("user logged in")` → unstructured, can't search/filter
> - `logger.info({ userId: "abc" }, "user logged in")` → JSON, searchable, has timestamps

</details>

---

### 1e. Create the seed data

> **📝 Try first:** Create `server/src/data/todos.json` with 3 sample todos. Each todo should follow the Todo interface you created. Make one of them already completed.

<details>
<summary>✅ See the code</summary>

```json
[
    {
        "id": "1",
        "text": "Learn React useState",
        "completed": false,
        "priority": "high",
        "createdAt": "2026-02-16T00:00:00.000Z"
    },
    {
        "id": "2",
        "text": "Build Express API",
        "completed": false,
        "priority": "medium",
        "createdAt": "2026-02-16T00:00:00.000Z"
    },
    {
        "id": "3",
        "text": "Set up Pino logging",
        "completed": true,
        "priority": "low",
        "createdAt": "2026-02-16T00:00:00.000Z"
    }
]
```

</details>

---

### 1f. Create the todo routes

> **📝 Try first:** Create `server/src/routes/todos.ts`. Build it piece by piece:
>
> **Part 1 — Setup & helpers:**
>
> - Import `Router`, `Request`, `Response` from express (`Request` and `Response` are types — use `import type` for them)
> - Import `readFileSync` and `writeFileSync` from `fs`
> - Import `join` from `path`
> - Import your logger and Todo type
> - Create a `router` using `Router()`
> - Create `DATA_PATH` using `join(__dirname, "../data/todos.json")`
> - Write a `readTodos()` function that reads the file and returns `Todo[]`
> - Write a `writeTodos(todos)` function that writes the array back to the file
>
> **Hint:** `readFileSync(path, "utf-8")` returns a string, `JSON.parse()` converts it to an object.

<details>
<summary>✅ See the setup code</summary>

```ts
import type { Request, Response } from "express";
import { Router } from "express";
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";
import logger from "../logger";
import type { Todo } from "../types";

const router = Router();
const DATA_PATH = join(__dirname, "../data/todos.json");

function readTodos(): Todo[] {
    const raw = readFileSync(DATA_PATH, "utf-8");
    return JSON.parse(raw);
}

function writeTodos(todos: Todo[]): void {
    writeFileSync(DATA_PATH, JSON.stringify(todos, null, 2));
}
```

</details>

> **Part 2 — GET /api/todos (list all):**
>
> - Read all todos using your helper
> - Log the count using Pino (`logger.info({ count }, "message")`)
> - Send them back as JSON response
>
> **Hint:** `router.get("/", (req, res) => { ... })`

<details>
<summary>✅ See the code</summary>

```ts
router.get("/", (req: Request, res: Response) => {
    const todos = readTodos();
    logger.info({ count: todos.length }, "Fetched all todos");
    res.json(todos);
});
```

</details>

> **Part 3 — POST /api/todos (create):**
>
> - Extract `text` and `priority` from `req.body` (default priority to `"medium"`)
> - **Validate the input** — never trust the client:
>     - Is `text` missing, not a string, or empty after trimming? → 400 error
>     - Is `text` over 200 characters? → 400 error
> - Create a new Todo object with `crypto.randomUUID()` for the id
> - Push it to the array, write to file, log it
> - Respond with **201** (created) and the new todo
>
> **Hint:** `text.trim()` removes whitespace. Check `typeof text !== "string"` too.

<details>
<summary>✅ See the code</summary>

```ts
router.post("/", (req: Request, res: Response) => {
    const { text, priority = "medium" } = req.body;

    if (!text || typeof text !== "string" || text.trim().length === 0) {
        res.status(400).json({ error: "Text is required" });
        return;
    }

    if (text.length > 200) {
        res.status(400).json({ error: "Text must be under 200 characters" });
        return;
    }

    const todos = readTodos();
    const newTodo: Todo = {
        id: crypto.randomUUID(),
        text: text.trim(),
        completed: false,
        priority,
        createdAt: new Date().toISOString(),
    };

    todos.push(newTodo);
    writeTodos(todos);
    logger.info({ id: newTodo.id }, "Created todo");

    res.status(201).json(newTodo);
});
```

</details>

> **Part 4 — PUT /api/todos/:id (toggle complete):**
>
> - Read all todos
> - Find the one matching `req.params.id`
> - If not found → 404
> - Toggle its `completed` value (`!todo.completed`)
> - Write back, log, return the updated todo
>
> **Hint:** `todos.find(t => t.id === req.params.id)`

<details>
<summary>✅ See the code</summary>

```ts
router.put("/:id", (req: Request, res: Response) => {
    const todos = readTodos();
    const todo = todos.find((t) => t.id === req.params.id);

    if (!todo) {
        res.status(404).json({ error: "Todo not found" });
        return;
    }

    todo.completed = !todo.completed;
    writeTodos(todos);
    logger.info({ id: todo.id, completed: todo.completed }, "Toggled todo");

    res.json(todo);
});
```

</details>

> **Part 5 — DELETE /api/todos/:id:**
>
> - Read all todos, save the original length
> - Filter out the one matching `req.params.id`
> - If the length didn't change → 404 (nothing was removed)
> - Write back, log, respond with **204** (no content)
>
> **Hint:** `todos.filter(t => t.id !== id)` removes the matching one. `res.status(204).send()` sends no body.

<details>
<summary>✅ See the code</summary>

```ts
router.delete("/:id", (req: Request, res: Response) => {
    let todos = readTodos();
    const before = todos.length;
    todos = todos.filter((t) => t.id !== req.params.id);

    if (todos.length === before) {
        res.status(404).json({ error: "Todo not found" });
        return;
    }

    writeTodos(todos);
    logger.info({ id: req.params.id }, "Deleted todo");

    res.status(204).send();
});

export default router;
```

</details>

---

### 1g. Create the Express server entry

> **📝 Try first:** Create `server/src/index.ts`. It needs to:
>
> - Import express and create an `app`
> - Add `express.json({ limit: "1mb" })` as middleware (parses JSON body + limits size)
> - Mount your todo routes at `"/api/todos"`
> - Listen on a PORT from environment (default 3001)
> - Log the startup using Pino
>
> **Hint:** `app.use("/api/todos", todoRoutes)`

<details>
<summary>✅ See the code</summary>

```ts
import express from "express";
import logger from "./logger";
import todoRoutes from "./routes/todos";

const app = express();

app.use(express.json({ limit: "1mb" }));

app.use("/api/todos", todoRoutes);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    logger.info({ port: PORT }, "Server running");
});
```

</details>

---

### 1h. Create `.env`

Create `server/.env`:

```
PORT=3001
NODE_ENV=development
LOG_LEVEL=info
```

---

### 1i. Test the server

```bash
cd server
bun run src/index.ts
```

Test with curl in another terminal:

```bash
# List all todos
curl http://localhost:3001/api/todos | jq

# Create a todo
curl -X POST http://localhost:3001/api/todos \
  -H "Content-Type: application/json" \
  -d '{"text": "My first todo", "priority": "high"}' | jq

# Toggle complete (replace <ID> with actual id from above)
curl -X PUT http://localhost:3001/api/todos/<ID> | jq

# Delete
curl -X DELETE http://localhost:3001/api/todos/<ID>
```

> ✅ **Checkpoint:** All 4 API endpoints work? Move to Step 2.

---

## Step 2 — Build the React Frontend

### 2a. Create the shared type

> **📝 Try first:** Create `web/src/types.ts` — same Todo interface as the server.

<details>
<summary>✅ See the code</summary>

```ts
export interface Todo {
    id: string;
    text: string;
    completed: boolean;
    priority: "low" | "medium" | "high";
    createdAt: string;
}
```

</details>

---

### 2b. Create the AddTodo component

> **📝 Try first:** Create `web/src/components/AddTodo.tsx`. Here's what it needs:
>
> - Accept an `onAdd` prop — a function that takes `(text: string, priority)`
> - Use `useState` for the text input value and the priority select
> - Use `useRef` on the input element so you can **focus it** after adding a todo
> - On form submit: prevent default, trim the text, call `onAdd`, clear the input, refocus
>
> **Hints:**
>
> - `const inputRef = useRef<HTMLInputElement>(null)`
> - `inputRef.current?.focus()` to focus
> - Use `<form onSubmit={handleSubmit}>` not button onClick

<details>
<summary>✅ See the code</summary>

```tsx
import { useState, useRef } from "react";

interface AddTodoProps {
    onAdd: (text: string, priority: "low" | "medium" | "high") => void;
}

export default function AddTodo({ onAdd }: AddTodoProps) {
    const [text, setText] = useState("");
    const [priority, setPriority] = useState<"low" | "medium" | "high">(
        "medium",
    );
    const inputRef = useRef<HTMLInputElement>(null);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        const trimmed = text.trim();
        if (!trimmed) return;

        onAdd(trimmed, priority);
        setText("");
        inputRef.current?.focus();
    }

    return (
        <form className="add-todo" onSubmit={handleSubmit}>
            <input
                ref={inputRef}
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="What needs to be done?"
                maxLength={200}
            />
            <select
                value={priority}
                onChange={(e) =>
                    setPriority(e.target.value as "low" | "medium" | "high")
                }
            >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
            </select>
            <button type="submit">Add</button>
        </form>
    );
}
```

</details>

---

### 2c. Create the TodoItem component

> **📝 Try first:** Create `web/src/components/TodoItem.tsx`. It receives:
>
> - `todo` — the Todo object
> - `onToggle` — function called with the todo's id
> - `onDelete` — function called with the todo's id
>
> It should render:
>
> - A checkbox (checked = todo.completed, onChange = toggle)
> - The todo text (with a CSS class for completed styling)
> - A priority badge with a class like `priority-high`
> - A delete button
>
> **Hint:** Add class `"completed"` to the container when `todo.completed` is true.

<details>
<summary>✅ See the code</summary>

```tsx
import type { Todo } from "../types";

interface TodoItemProps {
    todo: Todo;
    onToggle: (id: string) => void;
    onDelete: (id: string) => void;
}

export default function TodoItem({ todo, onToggle, onDelete }: TodoItemProps) {
    return (
        <div className={`todo-item ${todo.completed ? "completed" : ""}`}>
            <input
                type="checkbox"
                checked={todo.completed}
                onChange={() => onToggle(todo.id)}
            />
            <span className="todo-text">{todo.text}</span>
            <span className={`priority-badge priority-${todo.priority}`}>
                {todo.priority}
            </span>
            <button
                className="delete-btn"
                onClick={() => onDelete(todo.id)}
                aria-label="Delete todo"
            >
                ✕
            </button>
        </div>
    );
}
```

</details>

---

### 2d. Build the main App

> **📝 Try first:** Replace `web/src/App.tsx`. This is the big one. Build it in stages:
>
> **Stage 1 — State & fetch:**
>
> - State: `todos` (Todo[]), `loading` (boolean), `error` (string | null)
> - Use `useEffect` with `[]` to fetch from `"/api/todos"` on mount
> - Show "Loading..." while fetching
>
> **Stage 2 — Add todo (optimistic):**
>
> - Create a `handleAdd` function
> - IMMEDIATELY add a todo with a temp id (`"temp-" + Date.now()`) to state
> - THEN send POST to server
> - On success: replace the temp todo with the real one (server-generated id)
> - On failure: remove the temp todo from state (rollback)
>
> **Stage 3 — Toggle & delete (optimistic):**
>
> - `handleToggle`: flip `completed` in state instantly, send PUT in background, rollback on failure
> - `handleDelete`: remove from state instantly, send DELETE in background, rollback on failure
>
> **Stage 4 — Render:**
>
> - Header with title + count of uncompleted todos
> - AddTodo component
> - List of TodoItem components
> - Error toast at the bottom

<details>
<summary>✅ See the code</summary>

```tsx
import { useState, useEffect } from "react";
import AddTodo from "./components/AddTodo";
import TodoItem from "./components/TodoItem";
import type { Todo } from "./types";
import "./App.css";

const API_URL = "/api/todos";

export default function App() {
    const [todos, setTodos] = useState<Todo[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchTodos();
    }, []);

    async function fetchTodos() {
        try {
            const res = await fetch(API_URL);
            if (!res.ok) throw new Error("Failed to fetch");
            const data = await res.json();
            setTodos(data);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Something went wrong",
            );
        } finally {
            setLoading(false);
        }
    }

    async function handleAdd(
        text: string,
        priority: "low" | "medium" | "high",
    ) {
        const tempTodo: Todo = {
            id: "temp-" + Date.now(),
            text,
            completed: false,
            priority,
            createdAt: new Date().toISOString(),
        };
        setTodos((prev) => [...prev, tempTodo]);

        try {
            const res = await fetch(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text, priority }),
            });
            const realTodo = await res.json();
            setTodos((prev) =>
                prev.map((t) => (t.id === tempTodo.id ? realTodo : t)),
            );
        } catch {
            setTodos((prev) => prev.filter((t) => t.id !== tempTodo.id));
            setError("Failed to add todo");
        }
    }

    async function handleToggle(id: string) {
        setTodos((prev) =>
            prev.map((t) =>
                t.id === id ? { ...t, completed: !t.completed } : t,
            ),
        );
        try {
            await fetch(`${API_URL}/${id}`, { method: "PUT" });
        } catch {
            setTodos((prev) =>
                prev.map((t) =>
                    t.id === id ? { ...t, completed: !t.completed } : t,
                ),
            );
        }
    }

    async function handleDelete(id: string) {
        const previous = todos;
        setTodos((prev) => prev.filter((t) => t.id !== id));
        try {
            await fetch(`${API_URL}/${id}`, { method: "DELETE" });
        } catch {
            setTodos(previous);
        }
    }

    if (loading) return <div className="loading">Loading...</div>;

    return (
        <div className="app">
            <header className="header">
                <h1>My Todos</h1>
                <span className="count-badge">
                    {todos.filter((t) => !t.completed).length}
                </span>
            </header>

            <AddTodo onAdd={handleAdd} />

            <div className="todo-list">
                {todos.length === 0 ? (
                    <p className="empty">No todos yet. Add one above!</p>
                ) : (
                    todos.map((todo) => (
                        <TodoItem
                            key={todo.id}
                            todo={todo}
                            onToggle={handleToggle}
                            onDelete={handleDelete}
                        />
                    ))
                )}
            </div>

            {error && (
                <div className="error-toast" onClick={() => setError(null)}>
                    {error} (click to dismiss)
                </div>
            )}
        </div>
    );
}
```

</details>

---

### 2e. Style it (match the Stitch design)

> **📝 Try first:** Replace `web/src/App.css`. Look at your [Stitch design](https://stitch.withgoogle.com/projects/7163452302053366820) and try to match it. Key design tokens:
>
> - Background: `#1a1a2e`, Card: `#16213e`, Input: `#0f3460`
> - Accent purple: `#6c5ce7`, Success green: `#00b894`, Danger: `#e17055`
> - Border radius: `12px`
> - Font: Inter
>
> Think about: CSS variables in `:root`, flexbox layout, hover states, transitions, priority badge colors, completed state (opacity + strikethrough).

<details>
<summary>✅ See the CSS</summary>

```css
:root {
    --bg-primary: #1a1a2e;
    --bg-card: #16213e;
    --bg-input: #0f3460;
    --accent: #6c5ce7;
    --accent-hover: #5a4bd1;
    --success: #00b894;
    --danger: #e17055;
    --text-primary: #f8f9fa;
    --text-secondary: #a0a0b0;
    --radius: 12px;
    --shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
}

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family:
        "Inter",
        -apple-system,
        sans-serif;
    background: var(--bg-primary);
    color: var(--text-primary);
    min-height: 100vh;
    display: flex;
    justify-content: center;
    padding: 40px 20px;
}

.app {
    width: 100%;
    max-width: 600px;
}

.header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 24px;
}

.header h1 {
    font-size: 2rem;
    font-weight: 700;
}

.count-badge {
    background: var(--accent);
    color: white;
    font-size: 0.85rem;
    font-weight: 600;
    padding: 4px 12px;
    border-radius: 20px;
}

.add-todo {
    display: flex;
    gap: 8px;
    margin-bottom: 24px;
}

.add-todo input {
    flex: 1;
    padding: 12px 16px;
    background: var(--bg-input);
    border: 2px solid transparent;
    border-radius: var(--radius);
    color: var(--text-primary);
    font-size: 1rem;
    outline: none;
    transition: border-color 0.2s;
}

.add-todo input:focus {
    border-color: var(--accent);
}

.add-todo select {
    padding: 12px;
    background: var(--bg-input);
    border: none;
    border-radius: var(--radius);
    color: var(--text-primary);
    font-size: 0.9rem;
    cursor: pointer;
}

.add-todo button {
    padding: 12px 24px;
    background: var(--accent);
    border: none;
    border-radius: var(--radius);
    color: white;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    transition:
        background 0.2s,
        transform 0.1s;
}

.add-todo button:hover {
    background: var(--accent-hover);
}

.add-todo button:active {
    transform: scale(0.97);
}

.todo-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.todo-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 16px;
    background: var(--bg-card);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    transition:
        opacity 0.3s,
        transform 0.2s;
}

.todo-item:hover {
    transform: translateX(4px);
}

.todo-item.completed {
    opacity: 0.5;
}

.todo-item.completed .todo-text {
    text-decoration: line-through;
    color: var(--text-secondary);
}

.todo-item input[type="checkbox"] {
    width: 20px;
    height: 20px;
    accent-color: var(--success);
    cursor: pointer;
}

.todo-text {
    flex: 1;
    font-size: 1rem;
}

.priority-badge {
    font-size: 0.75rem;
    font-weight: 600;
    padding: 4px 10px;
    border-radius: 6px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

.priority-high {
    background: rgba(225, 112, 85, 0.2);
    color: #e17055;
}

.priority-medium {
    background: rgba(253, 203, 110, 0.2);
    color: #fdcb6e;
}

.priority-low {
    background: rgba(108, 92, 231, 0.2);
    color: #a29bfe;
}

.delete-btn {
    background: none;
    border: none;
    color: var(--text-secondary);
    font-size: 1.1rem;
    cursor: pointer;
    padding: 4px 8px;
    border-radius: 6px;
    transition:
        color 0.2s,
        background 0.2s;
}

.delete-btn:hover {
    color: var(--danger);
    background: rgba(225, 112, 85, 0.1);
}

.loading {
    text-align: center;
    padding: 60px;
    color: var(--text-secondary);
    font-size: 1.2rem;
}

.empty {
    text-align: center;
    padding: 40px;
    color: var(--text-secondary);
}

.error-toast {
    position: fixed;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    background: var(--danger);
    color: white;
    padding: 12px 24px;
    border-radius: var(--radius);
    cursor: pointer;
    animation: slideUp 0.3s;
}

@keyframes slideUp {
    from {
        opacity: 0;
        transform: translateX(-50%) translateY(20px);
    }
    to {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
    }
}
```

</details>

---

### 2f. Set up the Vite proxy

> **📝 Try first:** Edit `web/vite.config.ts`. You need to add a `server.proxy` config so that any request to `/api` gets forwarded to `http://localhost:3001`.
>
> Then change the `API_URL` in `App.tsx` to `"/api/todos"` (no `localhost`).
>
> **Why?** Frontend is on port 5173, backend on 3001. Without a proxy, the browser blocks cross-origin requests (CORS).

<details>
<summary>✅ See the code</summary>

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [react()],
    server: {
        proxy: {
            "/api": "http://localhost:3001",
        },
    },
});
```

</details>

---

## Step 3 — Run Both and Test

### 3a. Start the backend

```bash
cd server
bun run src/index.ts
```

### 3b. Start the frontend (separate terminal)

```bash
cd web
bun run dev
```

### 3c. Open `http://localhost:5173` and verify:

- [ ] Todos from `todos.json` appear
- [ ] Add new todos (instant optimistic UI)
- [ ] Toggle complete (strikethrough + fade)
- [ ] Delete todos
- [ ] Priority badges (color-coded)

---

## Step 4 — Add ESLint + Prettier

### 4a. Create `.prettierrc` in `01-todo-app/`

```json
{
    "semi": true,
    "singleQuote": false,
    "tabWidth": 4,
    "trailingComma": "all",
    "printWidth": 100
}
```

### 4b. Install & add format script

```bash
cd web
bun add -d prettier
```

Add to `web/package.json` scripts:

```json
"format": "prettier --write src/**/*.{ts,tsx,css}",
"format:check": "prettier --check src/**/*.{ts,tsx,css}"
```

---

## Step 5 — Write Your First Test

> **📝 Try first:** Create `server/src/routes/todos.test.ts`.
> Write 3 tests for todo validation:
>
> - Empty text should be invalid
> - Text over 200 chars should be invalid
> - Normal text should be valid
>
> Use `import { describe, it, expect } from "bun:test"`

<details>
<summary>✅ See the code</summary>

```ts
import { describe, it, expect } from "bun:test";

describe("Todo validation", () => {
    it("rejects empty text", () => {
        const text = "";
        const isValid = text.trim().length > 0;
        expect(isValid).toBe(false);
    });

    it("rejects text over 200 chars", () => {
        const text = "a".repeat(201);
        const isValid = text.length <= 200;
        expect(isValid).toBe(false);
    });

    it("accepts valid text", () => {
        const text = "Buy groceries";
        const isValid = text.trim().length > 0 && text.length <= 200;
        expect(isValid).toBe(true);
    });
});
```

</details>

Run: `cd server && bun test`

---

## 🧠 Key Concepts Recap

### `useState` — How React remembers things

```tsx
const [count, setCount] = useState(0);

// ❌ WRONG: count = 5 (React won't re-render)
// ✅ RIGHT: setCount(5)
// ✅ BEST:  setCount(prev => prev + 1) (when new depends on old)
```

### `useRef` vs `useState`

|                          | `useState` | `useRef`         |
| ------------------------ | ---------- | ---------------- |
| Triggers re-render?      | ✅ Yes     | ❌ No            |
| Persists across renders? | ✅ Yes     | ✅ Yes           |
| Use case                 | UI data    | DOM refs, timers |

### Optimistic UI Pattern

```
Click "Add" → 1. Add to state instantly (temp id)
             → 2. POST to server in background
             → 3. Success? Replace temp with real
             → 4. Failure? Remove from state (rollback)
```

### REST API Verbs

| Verb   | Purpose | Response Code      |
| ------ | ------- | ------------------ |
| GET    | Read    | 200 + data         |
| POST   | Create  | 201 + created item |
| PUT    | Update  | 200 + updated item |
| DELETE | Remove  | 204 (no body)      |

---

## ✅ Done Checklist

- [ ] Backend serves todos from JSON file
- [ ] All 4 CRUD endpoints work (test with curl)
- [ ] Frontend fetches and displays todos
- [ ] Add, toggle, delete all work with optimistic UI
- [ ] Pino logger outputs structured logs
- [ ] ESLint + Prettier configured
- [ ] At least 1 test passes with `bun test`
- [ ] UI matches the Stitch dark theme design
