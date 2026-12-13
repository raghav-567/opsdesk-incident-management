# OpsDesk: DevOps Incident Management

OpsDesk is a MERN application where on-call teams report incidents, triage them by severity and
status, assign them, discuss them in comments, and see a full activity history and a live
dashboard.

**The problem:** during an outage, teams track incidents across chat threads and spreadsheets, so
nobody can see at a glance what is open, how severe it is, who owns it or what has already been
tried. OpsDesk keeps one record per incident with its owner, a discussion thread and an audit
trail, plus a dashboard of where things stand.

**Stack:** React 18 + Vite · Node.js + Express 5 · MongoDB + Mongoose 9 · REST · Zod 4 ·
TanStack Query · React Router 7 · Axios · Tailwind CSS 4 · Lucide icons · node:test + Supertest ·
Vitest · Playwright · Docker · GitHub Actions

![Dashboard](docs/screenshots/dashboard.png)

## Features

- **Incidents:** create, view, edit, delete (soft delete), with human-readable keys (`INC-0042`)
- **Severity** Critical / High / Medium / Low and **status** Open / Investigating / Resolved,
  with resolve time tracked automatically (reopening is allowed)
- **Assignment** to team members, changeable inline
- **Comments** and an **activity timeline** that records who changed what and when
- **Dashboard:** unresolved counts, unresolved by severity, workload per assignee, mean time to
  resolve, incidents created per day (last 7 days), recent incidents. Every number links to the
  filtered list behind it.
- **Search, filter, sort, paginate:** search across title, description and key; multi-select
  status and severity; filter by assignee or unassigned; sort by created, updated, severity
  (most severe first), status (lifecycle order) or title. Filters live in the URL, so views can
  be shared and survive a reload.
- **Team management:** add members, change roles, deactivate and reactivate. Deactivated members
  keep their history but can no longer act or be assigned; the last active member cannot be
  deactivated. On an empty database the app points you to the Team page to add the first member.
- **Dark ops-console UI:** collapsible sidebar (remembered), a slide-out drawer and incident cards
  on phones, icons for severity, status and every timeline entry, and loading, empty and error
  states everywhere (including a specific "database unavailable" state that retries by itself)

### User workflows

1. **Report:** *Report incident* → title, severity, optional description, service, tags and
   assignee → you land on the new incident (`INC-xxxx`).
2. **Triage:** on the incident page, change status, severity or assignee inline; each change is
   logged in the timeline.
3. **Discuss:** add comments; they appear in the thread and the timeline.
4. **Find:** search and filter the incident list; share the URL of a filtered view.
5. **Resolve:** set the status to Resolved; the resolve time feeds the dashboard's mean time to
   resolve. Reopening clears it.
6. **Oversee:** the dashboard shows what is unresolved, how severe it is and who carries the load.
7. **Manage the team:** add, re-role, deactivate and reactivate members on the Team page.

## Screenshots

| Incident list (filters in the URL) | Incident detail (triage, comments, timeline) |
|---|---|
| ![Incident list](docs/screenshots/incident-list-filtered.png) | ![Incident detail](docs/screenshots/incident-detail.png) |
| **Team management** | **Form validation (shared Zod rules)** |
| ![Team](docs/screenshots/team.png) | ![Create validation](docs/screenshots/create-validation.png) |

| Phone: incident list | Phone: incident detail |
|---|---|
| <img src="docs/screenshots/mobile-list.png" width="300" alt="Incident list on a phone"> | <img src="docs/screenshots/mobile-detail.png" width="300" alt="Incident detail on a phone"> |

## Quick start (development)

Requirements: Node.js ≥ 20.19, npm ≥ 10, and Docker (for MongoDB). An Atlas URI works too.

```bash
docker compose up -d          # MongoDB 7 on localhost:27017
cp .env.example .env          # defaults work with the compose file
npm install                   # installs all workspaces
npm run seed                  # 6 team members, 40 incidents, comments, history (wipes the DB)
npm run dev                   # API on :4000, web app on http://localhost:5173
```

Pick who you are in the **"Acting as"** selector in the top bar. Every change and comment is
attributed to that team member. Skipping the seed is fine too: the app then asks you to add the
first team member on the Team page.

## Running in production

**One process, one port.** In production the API also serves the built web app:

```bash
npm run build                                  # client/dist
NODE_ENV=production MONGODB_URI=mongodb://… npm start   # http://localhost:4000
```

**One container.** The multi-stage `Dockerfile` builds the client and ships only the API's
production dependencies, running as a non-root user with a health check. With the compose file:

```bash
docker compose --profile app up -d --build     # MongoDB + OpsDesk on http://localhost:4000
docker compose --profile app run --rm -e NODE_ENV=development app node server/src/seed/seed.js   # optional demo data
```

**Deploying** (e.g. Render, Railway, Fly.io): create a MongoDB Atlas cluster, deploy this
repository as a Docker web service, and set `MONGODB_URI` (the Atlas `mongodb+srv://` URI) and
`CLIENT_ORIGIN` (the public URL). `/api/v1/health` is the readiness check. Serve it over HTTPS.
Read the limitations below first: there is no login.

## Scripts (repo root)

| Script | What it does |
|---|---|
| `npm run dev` | API (`node --watch`) and Vite dev server together |
| `npm run seed` | Resets the database to the demo data set (refuses when `NODE_ENV=production`) |
| `npm test` | Unit and API suites: shared (Vitest), server (node:test + Supertest), client (Vitest + RTL) |
| `npm run e2e` | Playwright in your installed Google Chrome against the real API and a real `mongod` (see Testing) |
| `npm run lint` | ESLint over the whole repo |
| `npm run build` | Production build of the client into `client/dist` |
| `npm start` | Starts the API; with `NODE_ENV=production` it also serves `client/dist` |
| `npm run format` | Prettier |

## Configuration

The server reads the repo-root `.env` and validates it with Zod at boot, so a bad config stops
startup with a clear message.

| Variable | Default | Notes |
|---|---|---|
| `MONGODB_URI` | *(required)* | `mongodb://…` or `mongodb+srv://…` |
| `PORT` | `4000` | API port |
| `CLIENT_ORIGIN` | `http://localhost:5173` | CORS allow-list |
| `NODE_ENV` | `production` | `development` / `test` / `production`. An unset value is treated as production (no stack traces, seeding refused); `.env.example` sets `development` |

In development, Vite proxies `/api` to the API, so the browser only ever talks to one origin.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React pages and components] --> Q[TanStack Query hooks] --> AX[Axios client<br/>X-User-Id, ApiError]
  end
  AX -->|/api/v1 JSON| R[Express routes]
  subgraph API [Express 5 API]
    R --> V[validate: shared Zod schemas] --> A[requireActor / requireDb] --> C[controllers: HTTP only] --> S[services: rules + activity log]
    S --> M[Mongoose models]
    EH[errorHandler: one error envelope]
  end
  M --> DB[(MongoDB)]
  SH[shared/: enums + Zod schemas] -.-> V
  SH -.-> UI
```

```
shared/   @opsdesk/shared: enums and Zod schemas used by BOTH the API and the forms
server/   Express API
  src/app.js              builds the app (no listen), so tests drive it with supertest
  src/server.js           env → DB (+ indexes) → listen, graceful shutdown; serves client/dist in production
  src/validators/         request schemas per resource (re-exported from @opsdesk/shared)
  src/middleware/         validate (Zod), actor (X-User-Id), requireDb (503), errorHandler, notFound, rateLimit
  src/models/             TeamMember, Incident, Comment, Activity, Counter
  src/modules/<feature>/  routes → controller (HTTP only) → service (rules, activity log)
  src/db/connect.js       Mongoose connection and index build; command buffering off, so an outage fails fast
  src/seed/               deterministic demo data
  test/                   node:test + Supertest: API, workflow, database-error, index, model and middleware tests
e2e/      Playwright specs and start-stack.js (real mongod + seed + Express on :4100)
client/   React SPA
  src/api/                one Axios instance (interceptors: X-User-Id, ApiError) + one module per resource
  src/hooks/              TanStack Query hooks, URL filters, current user
  src/components/         layout, ui kit, incidents, dashboard
  src/pages/              Dashboard, IncidentList, IncidentCreate, IncidentDetail, Team, NotFound
docs/     manual test checklist, screenshots
Dockerfile, docker-compose.yml, .github/workflows/ci.yml
```

## REST API (`/api/v1`)

Success responses are `{ "data": …, "meta"?: … }`; errors are
`{ "error": { "code", "message", "details"? } }`. Writes need an `X-User-Id` header naming an
active team member (except creating a team member, so the first one can be added).

| Method | Path | Notes |
|---|---|---|
| GET | `/health` | 200 `{ status: "ok", db: "connected", uptimeSeconds }`; **503** `{ status: "degraded", db: "disconnected" }` while MongoDB is down (usable as a readiness probe) |
| GET | `/team-members` | Active members, by name; `?includeInactive=true` adds deactivated ones (active first) |
| POST | `/team-members` | `{ name, email, role? }` → 201; duplicate email (any case) → 409 |
| PATCH | `/team-members/:id` | Any of `{ name, email, role, isActive }`; deactivating the last active member → 409 |
| GET | `/incidents` | Query: `q`, `status`, `severity` (comma lists), `assignee` (id or `unassigned`), `sort` (`createdAt\|updatedAt\|severity\|status\|title`), `order` (`asc\|desc`), `page`, `limit` (≤ 100) |
| POST | `/incidents` | `{ title, severity, description?, status?, assignee?, service?, tags? }` → 201 |
| GET | `/incidents/:id` | `:id` is an ObjectId or a key such as `INC-0042` (any case) |
| PATCH | `/incidents/:id` | Any subset of the create fields; unknown fields → 400 |
| DELETE | `/incidents/:id` | Soft delete → 204 |
| GET | `/incidents/:id/comments` | Oldest first |
| POST | `/incidents/:id/comments` | `{ body }` → 201 |
| GET | `/incidents/:id/activity` | Newest first |
| GET | `/stats/dashboard` | All dashboard aggregates in one call |

**Error codes:** `VALIDATION_ERROR` (400, with `details.fieldErrors`), `INVALID_ID` (400),
`INVALID_JSON` (400), `ACTOR_REQUIRED` / `INVALID_ACTOR` (400), `NOT_FOUND` (404),
`CONFLICT` (409), `PAYLOAD_TOO_LARGE` (413), `RATE_LIMITED` (429), `DATABASE_UNAVAILABLE` (503),
`INTERNAL_ERROR` (500; the stack trace is included only in development).

**When MongoDB is down,** every data route answers `503 DATABASE_UNAVAILABLE` at once instead of
hanging: a `requireDb` middleware checks the connection, Mongoose command buffering is off, and
the error handler maps driver connection errors (server selection, network, topology closed) to
503. The driver reconnects by itself. The UI says "Database unavailable" and retries with
backoff (up to 5 attempts, capped at 10 s).

Example:

```bash
curl -s 'localhost:4000/api/v1/incidents?status=Open,Investigating&sort=severity&limit=5'
curl -s -X PATCH localhost:4000/api/v1/incidents/INC-0003 \
  -H 'Content-Type: application/json' -H "X-User-Id: <team member id>" \
  -d '{"status":"Resolved"}'
```

## Design decisions

| Decision | Why |
|---|---|
| **No login; an "Acting as" selector sends `X-User-Id`** | Authentication was not in scope. The activity log needs a *who*, not a security boundary. **This is not security:** anyone can act as anyone. |
| **One set of Zod schemas in `shared/`** | The API and the forms validate with the same rules, so they cannot drift. Strict schemas reject unknown keys, which also stops operator injection such as `{"$ne": null}` before it reaches Mongoose. |
| **Routes → controller → service** | Controllers only translate HTTP; services hold the rules and write the activity log. Services never see `req`/`res`. |
| **Derived `severityRank` / `statusRank`** | Sorting by severity or status is semantic, not alphabetical. A single model hook keeps them and `resolvedAt` in sync, and updates always go through `doc.save()` so the hook runs. |
| **Soft delete** | Incident tools keep their audit trail. Deleted incidents disappear from every list, lookup and stat. Members are deactivated, never deleted, for the same reason. |
| **Activity as its own append-only collection** | Comments and history grow without limit, so they are not embedded in the incident. A PATCH is diffed and logged as one entry per kind of change (status, severity, assignment, other edits). Assignee changes keep a `{ id, name }` snapshot. |
| **Counter collection for `INC-xxxx`** | An atomic `$inc` upsert gives readable, unique, sequential keys. |
| **Indexes built explicitly after connecting** | Command buffering is off (see below), so Mongoose's automatic index build, which runs when models load before the connection exists, would fail silently. `connectDb()` runs `createIndexes()` (adds, never drops) and refuses to boot if existing data breaks a unique index. |
| **Regex search, not `$text`** | `$text` cannot match partial words. User input is regex-escaped. This is fine at this scale (see limitations). |
| **One `$facet` aggregation for the dashboard** | All the numbers come from one round trip over one consistent snapshot. |
| **Filters in the URL** | Views are shareable and reload-safe, and the back button works. |
| **Optimistic status and severity changes** | Triage feels instant. A failed change rolls back and shows a toast. Assignee changes wait for the server, which returns the member's name. |
| **Express 5** | Async errors reach the error handler without wrappers. |
| **Fail fast on a database outage (503)** | A clear, immediate answer beats a 10-second hang followed by a generic 500, and lets a load balancer route around the instance via `/health`. |
| **Axios with the fetch adapter** | Interceptors keep the actor header and error mapping in one place; the fetch adapter keeps `AbortSignal` cancellation. |
| **API serves the client in production** | One origin: no CORS in production, one thing to deploy, and client-side routes survive a reload. |

## Testing

```bash
npm test        # shared + server + client
npm run e2e     # Playwright, real stack, installed Chrome
```

CI (GitHub Actions) runs `npm audit`, lint, all of the above, the build and a Docker build on
every push and pull request.

- **shared** (26, Vitest): schema rules, coercion, strictness, and the exact user-facing error
  messages (Zod 4 silently dropped the v3 way of customising them; these tests pin them).
- **server** (125, Node's built-in test runner + Supertest): every endpoint (happy paths and
  400/404/409/413), a full lifecycle workflow (create → filter → severity → status → assign →
  comment → resolve → delete), every status transition, missing and malformed ids on all six
  incident `:id` routes, team management (edit, deactivate/reactivate, last-active guard),
  database errors (server-selection and network failures → 503, a real disconnect → 503 in under
  2 s plus recovery, duplicate key → 409, CastError → 400, ValidationError → 400, unknown → 500
  without leaking details), index creation on connect (no manual `syncIndexes()` anywhere),
  serving the built client, search, filter, sort and pagination, the activity diff, stats, the
  seed, models and middleware. Runs against `mongodb-memory-server`, so no database is needed;
  the first run downloads a `mongod` binary.
- **client** (71, Vitest + React Testing Library): the Axios client, URL filters (including
  rapid successive changes), list (table and mobile cards), create and edit forms, the detail
  page (inline triage with rollback, comments, timeline, delete), the dashboard, the Team page
  (add, duplicate email, deactivate, first-member onboarding), the drawer and collapsible
  sidebar, the database-down message and retry policy, the UI kit and the error boundary. Only
  the HTTP layer is mocked.
- **e2e** (13, Playwright): `e2e/start-stack.js` starts a real `mongod`, seeds it and runs the
  real Express app; Vite serves the client. The specs drive Google Chrome (`channel: 'chrome'`,
  no browser download) through the seven workflows and team management, checking each API
  response, then audit a database outage, the phone layout and console errors. Failures keep a
  screenshot and trace in `e2e-results/`.

A step-by-step manual checklist for the UI is in
[`docs/manual-test-checklist.md`](docs/manual-test-checklist.md).

### Bugs found and fixed during testing

| Bug | How it was found | Fix |
|---|---|---|
| **The running server had no MongoDB indexes**, so duplicate emails were accepted (201 instead of 409) and the unique incident key was not enforced | A live API probe against the real stack. The automated suites missed it because the test helper and e2e harness called `syncIndexes()` themselves | `connectDb()` builds indexes; tests no longer sync by hand; a regression test fails on the old code |
| Upgrading to Zod 4 turned every "Title is required"-style message into "Invalid input: expected string, received undefined" | Inspecting validation output after the upgrade (all tests still passed) | Ported to Zod 4's `error` option; tests now pin the messages |
| The e2e search step sometimes read an older list response | Intermittent e2e failure under load | List waits match their query string |
| Missing favicon logged a 404 in the console | The "no console errors" e2e audit | Added `favicon.svg` |
| Assignee pickers showed incidents of a deactivated member as "Unassigned" | Review while adding team management | Keep the current assignee selectable as "(deactivated)" |

## AI development experience: Code0

<!-- Drafted from the Code0 plans (~/.code0/plans) and the commit history. Before submitting,
make every "Verified independently" line match what you personally checked. -->

OpsDesk was built with the **Code0 VS Code extension** as a planning and implementation partner.
Code0 works plan-first: it inspects the repository, writes a plan with the decisions that need
approval, and implements it task by task only after the plan is approved. The two approved
plans are referenced in [`.code0/tasks/`](.code0/tasks/), and the commit history follows their
tasks.

### 1. Understanding the problem and planning the architecture

- **Code0:** inspected the empty repository and produced a 72-hour implementation plan:
  monorepo layout, data model, REST API, backend modules, React components, validation, error
  handling, testing and milestones. It listed ten decisions needing approval, each with a
  recommended default and the trade-off: no login with an "Acting as" selector, JavaScript ESM,
  an npm-workspaces monorepo with shared Zod schemas, soft delete, Tailwind, Docker for MongoDB,
  free status transitions with `resolvedAt`, `INC-0001` keys, Express 5 and the test runner.
- **Verified independently:** each decision against the assignment (for example, accepting no
  authentication only as a documented limitation, not a hidden one), and that the plan covered
  every required feature before approving it.
- **Outcome:** an approved 18-task plan, implemented task by task (15 commits on top of the
  scaffold).

### 2. API creation and database integration

- **Code0:** built the Mongoose models (TeamMember, Incident, Comment, Activity, Counter), the
  incident CRUD API, the append-only activity log with per-change diffs, comments, atomic
  `INC-xxxx` keys, search/filter/sort/pagination and the single `$facet` dashboard aggregation.
  It kept the routes → controller → service layering from the plan.
- **Verified independently:** API behaviour with curl and the Supertest suites (status codes,
  envelopes, soft-deleted incidents hidden everywhere), that strict Zod schemas reject operator
  injection (`{"$gt": ""}`), and that search input is regex-escaped.
- **Outcome:** a working REST API, all behaviour covered by API tests.

### 3. Component development and refactoring

- **Code0:** built the React client (dashboard, URL-synced incident list, create/edit form
  sharing the API's Zod rules, detail page with optimistic triage, comments and timeline). In
  a second planned round it moved the API layer to one Axios instance with interceptors, and
  redesigned the UI as a dark ops console with Lucide icons, a collapsible sidebar and a phone
  layout.
- **Verified independently:** the UI against the manual checklist in `docs/`, with DevTools
  open (network requests and a clean console), on desktop and phone widths, and that no page
  uses hard-coded data.
- **Outcome:** the current UI (see the screenshots), with 71 client tests that mock only HTTP.

### 4. Debugging: auditing the workflows in a real browser

- **Code0:** set up Playwright against the real Express API and a real `mongod`, drove the seven
  user workflows in Chrome, and followed a reproduce-first rule: every issue got a failing test
  or captured response before its fix. It also made the API fail fast when MongoDB is down
  (`503 DATABASE_UNAVAILABLE` instead of a 10-second hang), with a matching "database
  unavailable, retrying" UI state.
- **Verified independently:** stopped the database during a run and watched the API answer 503
  in under two seconds, the UI explain it, and everything recover when the database came back.
- **Outcome:** an e2e suite that checks each API response the UI triggers, plus the outage and
  phone-layout audits.

### 5. Testing

- **Code0:** migrated the server suite to Node's built-in test runner with Supertest. It added
  the cases asked for (creation, invalid data per field, missing and malformed ids on every
  `:id` route, updates, every status transition, comments, deletion, database errors via
  injected driver failures and a real disconnect) and wrote the manual frontend checklist.
- **Verified independently:** ran every suite and checked the reported numbers against the
  real output; no unexecuted test was reported as passing.
- **Outcome:** the suites listed under Testing, run in CI.

### What independent review caught

AI-generated tests can share the AI's blind spots. A later end-to-end review against the real
database found that the server never created its indexes. The cause was Code0's own fail-fast
change (turning off Mongoose's command buffering), and its test helpers had called
`syncIndexes()` by hand, so every suite still passed. The fix, a regression test that fails on
the old code, and the other findings are listed under *Bugs found and fixed during testing*.
The lesson: run probes against the real stack, not only the test harness.

## Known limitations and trade-offs

- **No authentication or authorisation** (see above). Keep the API off the public internet, or
  put it behind an authenticating proxy: anyone who can reach it can create, edit and deactivate
  team members (`POST /team-members` is open so the first member can be added) and can read the
  team list, including emails. Emails are left out of incident, comment and activity responses.
- **Behind a reverse proxy, set Express `trust proxy`** to the exact hop count. Otherwise every
  client shares one write rate-limit bucket (the proxy's IP). It is not set here because the
  right value depends on the deployment. Read requests are not rate-limited.
- **The local MongoDB has no login.** `docker-compose.yml` binds it to `127.0.0.1` only.
- **No multi-document transactions** (they need a replica set). The activity entry is written
  right after the incident change, so a crash between the two writes could lose one log entry.
- **Comments cannot be edited or deleted, and deleted incidents cannot be restored** from the UI
  or the API (the data is kept, so a restore is a small addition).
- **Regex search is not indexed.** That is fine for thousands of incidents; at larger scale,
  switch to Atlas Search or a `$text` index (the change is confined to `buildListFilter`).
- **Offset pagination**, which can skip or repeat rows if data changes between pages.
- **The dashboard polls every 60 s.** There are no websockets.
- Times on the 7-day chart are grouped by **UTC** day.
- Helmet's default Content-Security-Policy includes `upgrade-insecure-requests`, so serve the
  production app over HTTPS (or on `localhost`).
