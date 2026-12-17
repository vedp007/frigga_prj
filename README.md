# ApplyTrack: Job Application Tracker (MERN)

ApplyTrack is a full-stack web app for tracking job and internship applications. Each application moves through a
pipeline (**Wishlist → Applied → Interview → Offer / Rejected**). The app keeps a timeline of every status
change, lists the follow-ups due this week, and shows how many of your applications got a reply.

> **Problem it solves:** Job seekers often send dozens of applications and keep track of them in scattered notes,
> spreadsheets and email threads. Then they forget to follow up or lose track of where each one stands. ApplyTrack keeps
> everything in one place: the role, its status history, notes, links and follow-up dates.

---

## Screenshots

| Dashboard | Applications list |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.jpg) | ![Applications](docs/screenshots/applications.jpg) |

| Application detail + timeline | Registration with validation |
| --- | --- |
| ![Detail](docs/screenshots/detail.jpg) | ![Register](docs/screenshots/register.jpg) |

<!-- Optional: add a short demo GIF/video link here, e.g. docs/demo.gif or a Loom/YouTube URL -->

---

## Features

**Authentication**
- Register and log in with email and password. Passwords are hashed with bcrypt, and sessions use JWTs.
- Protected routes on both client and server. An expired or invalid token logs the user out automatically.
- If the API is unreachable, the app shows a retryable error and keeps the user logged in.
- Rate limiting on the login and register endpoints.

**Applications (full CRUD)**
- Create, view, edit and delete applications: company, role, status, location, job URL, salary, applied date, follow-up date and notes.
- One-click status changes from the detail page. Every change is recorded in a **status timeline**.
- **Search** by company, role or location (debounced), **filter** by status, **sort**, and **paginate**.
  Filters are kept in the URL, so they survive a refresh and can be shared as links.

**Dashboard**
- Totals per status, a pipeline chart, the **response rate** (how many sent applications got an interview, offer or rejection) and **follow-ups due in the next 7 days**.

**Validation and error handling**
- Every request body and query string is validated on the server with Zod. Errors come back per field, in one JSON shape.
- The client checks the same rules for instant feedback, and also shows the server's per-field errors next to the inputs.
- One central Express error handler deals with validation errors, bad ObjectIds, duplicate keys, malformed JSON, unknown routes and unexpected errors.
- Every query is scoped to the logged-in user, so users can never read or change each other's data (covered by tests).

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, React Router 7, Vite, plain CSS |
| Backend | Node.js (20+), Express 5 |
| Database | MongoDB with Mongoose 9 |
| Auth and security | JSON Web Tokens, bcryptjs, helmet, CORS, express-rate-limit |
| Validation | Zod |
| Testing | `node:test` (Node's built-in test runner), Supertest, mongodb-memory-server |
| Tooling | nodemon, concurrently, oxlint |

---

## Architecture

```
                    ┌────────────────────────── client (React + Vite) ───────────────────────────┐
                    │ pages/        Dashboard, Applications, Detail, Form, Auth                    │
 Browser  ───────▶  │ components/   Layout, ProtectedRoute, ApplicationForm, FormField, ...        │
                    │ context/      AuthContext (user, login/logout, session check)                │
                    │ api/          client.js (fetch wrapper: token, errors) → auth.js / apps.js   │
                    └──────────────────────────────┬──────────────────────────────────────────────┘
                                                   │  /api/*  (Vite dev proxy → :5000)
                    ┌──────────────────────────────▼──── server (Express) ───────────────────────┐
                    │ routes/       authRoutes, applicationRoutes                                 │
                    │ middleware/   requireAuth (JWT) → validate(zodSchema) → controller          │
                    │ controllers/  authController, applicationController                         │
                    │ models/       User, Application (Mongoose schemas, hooks, indexes)          │
                    │ middleware/   errorHandler → { error: { message, details? } }               │
                    └──────────────────────────────┬──────────────────────────────────────────────┘
                                                   ▼
                                               MongoDB
```

**How a request flows** (for example `PATCH /api/applications/:id`):
1. `requireAuth` checks the Bearer token, loads the user and attaches it as `req.user`.
2. `validate(updateApplicationSchema)` parses the body with Zod: it trims strings, turns date strings into dates and rejects unknown fields. The clean data goes into `req.validated.body`.
3. The controller loads the application **filtered by `_id` and `user`**. If it isn't found, the result is a 404, so another user's document is never revealed.
4. The controller applies the changes and calls `save()`. The model's `pre('save')` hook adds an entry to `statusHistory` if the status changed.
5. Any error thrown along the way reaches `errorHandler`, which turns it into the standard JSON error response.

**Project structure**
```
frigga/
├── client/                 React frontend (Vite)
│   └── src/{api,components,context,hooks,pages,utils}
├── server/                 Express API
│   ├── src/
│   │   ├── app.js          builds the Express app (no listen, so tests can import it)
│   │   ├── server.js       entry point
│   │   ├── startServer.js  connects to the DB, starts listening, shuts down cleanly
│   │   ├── config/ controllers/ middleware/ models/ routes/ utils/ validators/
│   ├── scripts/            seed data, in-memory demo server
│   └── tests/              API integration tests
└── docs/screenshots/
```

### REST API

All `/api/applications` routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/health` | Health check, including DB connection state |
| POST | `/api/auth/register` | `{ name, email, password }` → `{ user, token }` |
| POST | `/api/auth/login` | `{ email, password }` → `{ user, token }` |
| GET | `/api/auth/me` | Returns the current user |
| GET | `/api/applications` | List. Query: `status`, `search`, `sort` (`-updatedAt`, `appliedDate`, `company`, ...), `page`, `limit` (max 100) |
| POST | `/api/applications` | Create (`company` and `role` are required) |
| GET | `/api/applications/stats` | Dashboard numbers |
| GET | `/api/applications/:id` | Get one |
| PATCH | `/api/applications/:id` | Partial update (an empty date string clears that date) |
| DELETE | `/api/applications/:id` | Delete → `204` |

Error shape: `{ "error": { "message": "Validation failed", "details": [{ "field": "company", "message": "Company is required" }] } }`

---

## Setup and installation

**Prerequisites:** Node.js 20 or newer, and npm. MongoDB is optional, because the app can run against an in-memory database (see below).

```bash
git clone https://github.com/vedp007/frigga_prj.git applytrack
cd applytrack
npm run install:all          # installs root, server and client dependencies
```

Configure the server. This step is optional, because sensible development defaults are built in:

```bash
cp server/.env.example server/.env
# then edit MONGO_URI / JWT_SECRET as needed
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | API port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/applytrack` | Local MongoDB or a MongoDB Atlas connection string |
| `JWT_SECRET` | dev-only fallback | **Required in production** |
| `JWT_EXPIRES_IN` | `7d` | How long a token is valid |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origin |

## Running the application

**Option A: with your own MongoDB (local or Atlas)**
```bash
npm run seed --prefix server   # optional: demo user + sample data
npm run dev                    # API on :5000, React app on :5173
```

**Option B: no MongoDB installed (quickest for reviewers)**
```bash
npm run dev:memory
```
This starts a temporary in-memory MongoDB (the first run downloads a MongoDB binary) and seeds demo data. The data is lost when you stop it.

Then open **http://localhost:5173** and log in with the demo account:
`demo@applytrack.dev` / `demo1234`, or register a new account.

**Production build:** `npm run build` writes the client to `client/dist`. Run the API with `npm start --prefix server`.

---

## Testing

```bash
npm test
```

The test suite contains **17 API integration tests**. They run against a real (in-memory) MongoDB through Supertest. They cover:

- **Auth:** registration, password hashing, the hash never being returned, email normalisation, per-field validation errors, duplicate emails (409), login success and failure with a generic message, protected `/me`, malformed JSON (400), unknown routes (404).
- **Applications:** create with defaults and initial history, validation (required fields, enum, URL scheme, unknown fields such as `user`, invalid dates), filter, search, sort and pagination, regex characters in search treated as plain text, status history updated only on a real status change, clearing dates, delete, malformed id (400), **isolation between users** (another user's document returns 404 for read, update and delete), and dashboard stats.

**Manual testing in the browser:** registration validation, register → empty dashboard → create → status change → timeline → edit → delete → 404 page, login with a wrong password, the demo account's dashboard numbers, search combined with a status filter, the empty "no results" state, and the API being down while logged in.

### Bugs found and fixed during testing
1. **Emails with surrounding spaces were rejected.** Zod checked the email format *before* trimming it. Fixed by normalising first: `z.string().trim().toLowerCase().pipe(z.email())`.
2. **Tests ran with development settings.** `process.env.NODE_ENV = 'test'` was set in the test helper, but ESM imports are hoisted, so `config/env.js` had already been loaded. Fixed by moving it into a separate `setupEnv.js` that is imported first.
3. **The wrong field error was shown.** When the password broke several rules, the UI showed the *last* message ("must contain a number") instead of the first ("at least 8 characters"). Fixed so the first error for each field wins.
4. **Users were logged out when the API was down.** If the startup session check failed for any reason, the token was cleared. Now only a `401` logs the user out. Network and server errors show a retryable message instead.
5. **The in-memory dev database downloaded MongoDB again** (around 880 MB) instead of using the binary the tests had already cached. Fixed by pointing it at the same cache folder.

---

## Known limitations
- **Token storage:** the JWT is kept in `localStorage` to keep things simple. An `httpOnly` cookie with refresh tokens would be safer against XSS.
- There is no password reset, email verification or account deletion yet.
- Search uses a case-insensitive regex. That works well for one user's data, but a MongoDB text index or Atlas Search would scale better.
- Follow-up reminders only appear on the dashboard. There are no email or push notifications.
- Dates are stored as UTC midnight from `<input type="date">`, so they can show one day off in time zones far from UTC.
- The frontend has no automated tests. The API is tested automatically, and the UI was tested by hand.
- Rate limiting is stored in memory, so it is per process and not shared between server instances.

---

## AI development experience: Code0

<!--
  TODO (author): Fill this section in with your OWN real experience using the Code0 VS Code extension
  (https://marketplace.visualstudio.com/items?itemName=frigga.code0) on this codebase.
  Reviewers will ask you about it, so describe only what you actually did.
  For each activity: what you asked Code0, how it helped, what you verified yourself, and the final outcome.
-->

**How I used Code0 overall:** _TODO_

| # | Development activity | How Code0 helped | What I verified independently | Outcome |
| --- | --- | --- | --- | --- |
| 1 | _e.g. Understanding the request flow (auth → validate → controller → errorHandler)_ | _TODO_ | _TODO_ | _TODO_ |
| 2 | _e.g. API creation / refactoring a controller_ | _TODO_ | _TODO_ | _TODO_ |
| 3 | _e.g. Database integration: Mongoose schema, indexes, pre-save hook_ | _TODO_ | _TODO_ | _TODO_ |
| 4 | _e.g. Debugging one of the bugs listed above_ | _TODO_ | _TODO_ | _TODO_ |
| 5 | _e.g. Writing or extending the API tests_ | _TODO_ | _TODO_ | _TODO_ |

---

## License
MIT
