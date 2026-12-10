
// Project 4: Personal Dashboard connected to our own Express.js API.
// All requests use relative URLs, so they work locally and on the deployed site.
const USERS_URL = "/api/users";   // Express proxies JSONPlaceholder for us.
const ITEMS_URL = "/api/items";   // Our own RESTful task endpoints.
const CONFIG_URL = "/api/config"; // Values that come from environment variables.

const usersGrid = document.getElementById("usersGrid");
const apiStatus = document.getElementById("apiStatus");
const userCount = document.getElementById("userCount");
const searchInput = document.getElementById("searchInput");
const loadUsersBtn = document.getElementById("loadUsersBtn");
const reloadBtn = document.getElementById("reloadBtn");
const clearBtn = document.getElementById("clearBtn");

let allUsers = []; // Data received from the public API.
let requestController = null;

// Show useful feedback while loading, after success, and on errors.
function setApiStatus(message, type = "") {
  apiStatus.textContent = message;
  apiStatus.className = `message ${type}`;
}

function setLoading(isLoading) {
  loadUsersBtn.disabled = isLoading;
  reloadBtn.disabled = isLoading;
}

// Fetch user data with async/await and catch network/server errors.
async function fetchUsers() {
  if (requestController) requestController.abort();
  const controller = new AbortController();
  requestController = controller;
  setLoading(true);
  setApiStatus("Loading data…", "loading");
  usersGrid.replaceChildren();
  userCount.textContent = "0 users";

  try {
    const response = await fetch(USERS_URL, { signal: controller.signal });
    if (!response.ok) throw new Error(`Server responded with ${response.status}`);

    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("Unexpected data format");

    allUsers = data;
    renderUsers();
  } catch (error) {
    if (error.name === "AbortError") return;
    allUsers = [];
    userCount.textContent = "0 users";
    setApiStatus("Could not load users. Check your internet connection and click Reload Data.", "error");
    console.error("API error:", error);
  } finally {
    if (requestController === controller) {
      setLoading(false);
      requestController = null;
    }
  }
}

// Display user cards, with a details button on each card.
function renderUsers() {
  const query = searchInput.value.trim().toLowerCase();
  const matches = allUsers.filter(user =>
    user.name.toLowerCase().includes(query) ||
    user.address.city.toLowerCase().includes(query)
  );
  usersGrid.replaceChildren();
  userCount.textContent = `${matches.length} user${matches.length === 1 ? "" : "s"}`;

  if (matches.length === 0) {
    setApiStatus("No results found", "");
    return;
  }

  matches.forEach(user => {
    const card = document.createElement("article");
    card.className = "user-card";

    const heading = document.createElement("h3");
    heading.textContent = user.name;
    const email = document.createElement("p");
    email.textContent = `Email: ${user.email}`;
    const city = document.createElement("p");
    city.textContent = `City: ${user.address.city}`;

    const details = document.createElement("div");
    details.className = "details";
    details.hidden = true;
    const phone = document.createElement("p");
    phone.textContent = `Phone: ${user.phone}`;
    const company = document.createElement("p");
    company.textContent = `Company: ${user.company.name}`;
    const website = document.createElement("p");
    website.textContent = `Website: ${user.website}`;
    details.append(phone, company, website);

    const button = document.createElement("button");
    button.className = "small-btn";
    button.textContent = "See Details";
    button.type = "button";
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", () => {
      details.hidden = !details.hidden;
      button.textContent = details.hidden ? "See Details" : "Hide Details";
      button.setAttribute("aria-expanded", String(!details.hidden));
    });

    card.append(heading, email, city, button, details);
    usersGrid.appendChild(card);
  });
  setApiStatus(`Successfully loaded data. Showing ${matches.length} user${matches.length === 1 ? "" : "s"}.`, "success");
}

loadUsersBtn.addEventListener("click", fetchUsers);
reloadBtn.addEventListener("click", fetchUsers);
searchInput.addEventListener("input", renderUsers);
clearBtn.addEventListener("click", () => {
  if (requestController) requestController.abort();
  requestController = null;
  setLoading(false);
  allUsers = [];
  searchInput.value = "";
  usersGrid.replaceChildren();
  userCount.textContent = "0 users";
  setApiStatus("Data cleared. Click View All Users to load it again.");
});

// ---------- Tasks: now stored on the Express server ----------
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");
const taskStatus = document.getElementById("taskStatus");
const taskCount = document.getElementById("taskCount");
const addTaskBtn = taskForm.querySelector("button[type='submit']");
let tasks = [];

// Small helper: sends a request, parses the JSON reply, and turns
// error responses (like 400 or 404) into thrown Errors with a readable message.
async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `Server responded with ${response.status}`);
  return body;
}

// GET /api/items -> load the saved tasks when the page opens.
async function loadTasks() {
  taskStatus.textContent = "Loading tasks…";
  try {
    tasks = await apiRequest(ITEMS_URL);
    renderTasks(); // Shows the "No tasks yet" message if the list is empty.
    if (tasks.length > 0) taskStatus.textContent = "Tasks loaded from the server.";
  } catch (error) {
    console.error("Task load error:", error);
    taskStatus.textContent = "Could not load tasks. Refresh the page to try again.";
  }
}

// POST /api/items -> create a task on the server.
async function addTask(text) {
  addTaskBtn.disabled = true;
  taskStatus.textContent = "Saving task…";
  try {
    const created = await apiRequest(ITEMS_URL, { method: "POST", body: JSON.stringify({ text }) });
    tasks.push(created);
    taskInput.value = "";
    renderTasks();
    taskStatus.textContent = "Task saved on the server.";
  } catch (error) {
    taskStatus.textContent = `Could not add task: ${error.message}`;
  } finally {
    addTaskBtn.disabled = false;
  }
}

// PATCH /api/items/:id -> mark a task done or not done.
async function toggleTask(task, done) {
  try {
    const updated = await apiRequest(`${ITEMS_URL}/${task.id}`, { method: "PATCH", body: JSON.stringify({ done }) });
    task.done = updated.done;
    renderTasks();
    taskStatus.textContent = "Changes saved on the server.";
  } catch (error) {
    taskStatus.textContent = `Could not update task: ${error.message}`;
    renderTasks(); // Reset the checkbox to the real value.
  }
}

// DELETE /api/items/:id -> remove a task.
async function removeTask(task) {
  try {
    await apiRequest(`${ITEMS_URL}/${task.id}`, { method: "DELETE" });
    tasks = tasks.filter(t => t.id !== task.id);
    renderTasks();
    taskStatus.textContent = "Task removed.";
  } catch (error) {
    taskStatus.textContent = `Could not remove task: ${error.message}`;
  }
}

// Redraw the task list from the tasks array.
function renderTasks() {
  taskList.replaceChildren();
  taskCount.textContent = `${tasks.length} task${tasks.length === 1 ? "" : "s"}`;
  if (tasks.length === 0) {
    taskStatus.textContent = "No tasks yet. Add one above.";
    return;
  }
  tasks.forEach(task => {
    const item = document.createElement("li");
    item.className = `task-item${task.done ? " done" : ""}`;
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.addEventListener("change", () => toggleTask(task, checkbox.checked));
    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;
    label.append(checkbox, text);

    const remove = document.createElement("button");
    remove.textContent = "Remove";
    remove.type = "button";
    remove.className = "small-btn secondary";
    remove.addEventListener("click", () => removeTask(task));
    item.append(label, remove);
    taskList.appendChild(item);
  });
}

taskForm.addEventListener("submit", event => {
  event.preventDefault();
  const text = taskInput.value.trim();
  if (!text) return;
  addTask(text);
});

// GET /api/config -> shows the APP_TITLE environment variable set on the server.
async function loadConfig() {
  try {
    const config = await apiRequest(CONFIG_URL);
    document.getElementById("appTitle").textContent = config.appTitle;
    document.title = `${config.appTitle} | Project 4`;
  } catch (error) {
    console.warn("Could not load config; using default title.", error);
  }
}

loadConfig();
loadTasks();
document.getElementById("todayDate").textContent = new Date().toLocaleDateString(undefined, {
  weekday: "long", month: "short", day: "numeric", year: "numeric"
});
