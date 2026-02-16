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

router.get("/", (req: Request, res: Response) => {
    const todos = readTodos();
    logger.info({ count: todos.length }, "Fetched all todos");
    res.json(todos);
});
router.post("/", (req: Request, res: Response) => {
    const { text, priority = "medium" } = req.body;

    if (!text || typeof text != "string" || text.trim().length === 0) {
        res.status(400).json({ error: "text is required" });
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

router.put("/:id", (req: Request, res: Response) => {
    const todos = readTodos();
    const todo: Todo | undefined = todos.find((t) => t.id === req.params.id);
    if (!todo) {
        res.status(404).json({ error: "Todo not found" });
        return;
    }
    todo.completed = !todo.completed;
    writeTodos(todos);
    logger.info({ id: todo.id }, "Updated todo");
    res.json(todo);
});

router.delete("/:id", (req: Request, res: Response) => {
    let todos = readTodos();
    const intiallength = todos.length;
    todos = todos.filter((t) => t.id !== req.params.id);

    if (todos.length === intiallength) {
        res.status(404).json({ error: "Todo not found" });
        return;
    }
    writeTodos(todos);
    logger.info({ id: req.params.id }, "Deleted todo");
    res.status(204).send();
});
export default router;
