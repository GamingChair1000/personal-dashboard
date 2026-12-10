# My Personal Dashboard: Project 4 (Express.js + Cloud Deployment)

**Live URL:** `https://YOUR-APP-NAME.onrender.com` <!-- replace after deploying -->

## Project Overview
A full-stack personal dashboard. The Project 3 front-end now talks to a real
Express.js back-end instead of browser-only code, and the whole app is deployed
to the cloud.

### Features
- **Express REST API** with JSON responses, `express.json()` and a request-logging middleware
- **Task manager** (add, complete, remove) stored on the server through `/api/items`
- **User directory** loaded through `/api/users` (the server reads JSONPlaceholder), with search by name or city and a "See Details" toggle on each card
- **Environment variables**: `APP_TITLE` changes the dashboard heading, `PORT`, `USERS_API_URL` and `MAX_ITEMS` are also configurable
- **UX**: loading messages, friendly error messages, responsive card grid, hover effects and subtle animations, accessible labels and `aria-live` status messages

## Project Structure
```
final_project/
├── server.js                  # Express back-end
├── package.json
├── README.md
├── screenshots/               # live app + deployment screenshots
└── public/
    ├── index.html
    ├── dashboard_project.js   # front-end logic (fetch calls)
    └── style.css
```

## API Endpoints
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/items` | List all tasks |
| POST | `/api/items` | Create a task. Body: `{ "text": "..." }` (returns 201) |
| PATCH | `/api/items/:id` | Mark done or not done. Body: `{ "done": true }` |
| DELETE | `/api/items/:id` | Remove a task |
| GET | `/api/users` | Users from JSONPlaceholder (proxied) |
| GET | `/api/config` | Public settings from environment variables |

Errors return JSON such as `{ "error": "Task text is required." }` with a 400, 404 or 502 status.

## Run Locally
```bash
npm install
npm start
# open http://localhost:3000
```
Try a different title: `APP_TITLE="Sam's Dashboard" npm start` (macOS/Linux) or
`$env:APP_TITLE="Sam's Dashboard"; npm start` (Windows PowerShell).

## Environment Variables
| Variable | Default | Purpose |
|----------|---------|---------|
| `PORT` | `3000` | Port the server listens on (set automatically by Render) |
| `APP_TITLE` | `My Personal Dashboard` | Heading and browser tab title |
| `USERS_API_URL` | JSONPlaceholder `/users` | Source for the user data |
| `MAX_ITEMS` | `50` | Maximum number of stored tasks |

## Deployment Steps (Render)
1. Push this folder to a GitHub repository (`node_modules` is excluded by `.gitignore`).
2. On [render.com](https://render.com), click **New → Web Service** and connect the repository.
3. Use these settings:
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance type:** Free
4. Open **Environment** and add `APP_TITLE` = `My Personal Dashboard (Live)`.
5. Click **Create Web Service**. When the deploy finishes, open the public `onrender.com` URL.

### Verifying the environment variable
1. In Render, change `APP_TITLE` to a new value (for example `Deployed Dashboard v2`) and save.
2. Render redeploys automatically (or click **Manual Deploy**).
3. Reload the site. The page heading and tab title show the new value, and
   `https://YOUR-APP-NAME.onrender.com/api/config` returns it as JSON.

## Special Configuration / Notes
- Tasks are kept **in memory**, so they reset when the server restarts or redeploys. A database would be the next step for permanent storage.
- Render's free tier sleeps after inactivity, so the first request may take about 30 seconds.
- Requires Node 18 or newer (uses the built-in `fetch`).

## Screenshots
- `screenshots/live-app.png`: the deployed dashboard in the browser
- `screenshots/deployment.png`: the Render dashboard / deploy logs
