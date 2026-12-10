// Project 4: Express.js back-end for the Personal Dashboard.
// Serves the front-end files and exposes a small RESTful JSON API.
const express = require("express");
const path = require("path");

const app = express();

// ---------- Configuration (environment variables) ----------
// Every value falls back to a sensible default so the app also runs locally.
const PORT = process.env.PORT || 3000;                       // Cloud platforms inject PORT.
const APP_TITLE = process.env.APP_TITLE || "My Personal Dashboard"; // Shown in the page header.
const USERS_API_URL =
  process.env.USERS_API_URL || "https://jsonplaceholder.typicode.com/users";
const MAX_ITEMS = Number(process.env.MAX_ITEMS) || 50;       // Limit on stored tasks.

// ---------- In-memory data store ----------
// Simple array instead of a database. Data resets when the server restarts.
let items = [{ id: 1, text: "Deploy my dashboard", done: false }];
let nextId = 2;

// ---------- Middleware ----------
// 1) Simple request logger: method, URL, status code, and time taken.
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`);
  });
  next(); // Pass control to the next handler.
});

// 2) Parse JSON request bodies into req.body.
app.use(express.json());

// 3) Serve the front-end (index.html, CSS, JS) from /public.
app.use(express.static(path.join(__dirname, "public")));

// ---------- API routes ----------
// GET /api/config -> public settings read from environment variables.
app.get("/api/config", (req, res) => {
  res.json({ appTitle: APP_TITLE, maxItems: MAX_ITEMS });
});

// GET /api/items -> list all tasks.
app.get("/api/items", (req, res) => {
  res.json(items);
});

// POST /api/items -> create a task. Body: { "text": "Buy milk" }
app.post("/api/items", (req, res) => {
  const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
  if (!text) return res.status(400).json({ error: "Task text is required." });
  if (text.length > 100) return res.status(400).json({ error: "Task text must be 100 characters or fewer." });
  if (items.length >= MAX_ITEMS) {
    return res.status(400).json({ error: `Task limit reached (${MAX_ITEMS}). Remove one first.` });
  }
  const item = { id: nextId++, text, done: false };
  items.push(item);
  res.status(201).json(item);
});

// PATCH /api/items/:id -> mark a task done/not done. Body: { "done": true }
app.patch("/api/items/:id", (req, res) => {
  const item = items.find(i => i.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: "Task not found." });
  if (typeof req.body.done !== "boolean") {
    return res.status(400).json({ error: "\"done\" must be true or false." });
  }
  item.done = req.body.done;
  res.json(item);
});

// DELETE /api/items/:id -> remove a task.
app.delete("/api/items/:id", (req, res) => {
  const index = items.findIndex(i => i.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: "Task not found." });
  const [removed] = items.splice(index, 1);
  res.json(removed);
});

// GET /api/users -> proxies the public JSONPlaceholder API.
// Going through our own server keeps the front-end talking to one origin.
app.get("/api/users", async (req, res) => {
  try {
    const upstream = await fetch(USERS_API_URL);
    if (!upstream.ok) throw new Error(`Upstream responded with ${upstream.status}`);
    res.json(await upstream.json());
  } catch (error) {
    console.error("Users API error:", error.message);
    res.status(502).json({ error: "Could not reach the users service." });
  }
});

// ---------- Error handling ----------
// Unknown /api routes return JSON instead of an HTML page.
app.use("/api", (req, res) => {
  res.status(404).json({ error: "API route not found." });
});

// Catches problems such as malformed JSON bodies.
app.use((err, req, res, next) => {
  console.error(err.message);
  const status = err.status || 500;
  res.status(status).json({ error: status === 400 ? "Invalid JSON in request body." : "Internal server error." });
});

app.listen(PORT, () => {
  console.log(`Dashboard running on port ${PORT} as "${APP_TITLE}"`);
});
