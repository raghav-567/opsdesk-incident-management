# OpsDesk: DevOps Incident Management

OpsDesk is a MERN application where on-call teams report incidents, triage them by severity and
status, assign them, discuss them in comments, and see a full activity history and a live
dashboard.

**Stack:** React 18 + Vite · Node.js + Express 5 · MongoDB + Mongoose 8 · REST · Zod ·
TanStack Query · Tailwind CSS · Vitest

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

## Quick start

Requirements: Node.js ≥ 20.11, npm ≥ 10, and Docker (for MongoDB). An Atlas URI works too.

```bash
docker compose up -d          # MongoDB 7 on localhost:27017
cp .env.example .env          # defaults work with the compose file
npm install                   # installs all workspaces
npm run seed                  # 6 team members, 40 incidents, comments, history (wipes the DB)
npm run dev                   # API on :4000, web app on http://localhost:5173
```

Pick who you are in the **"Acting as"** selector in the top bar. Every change and comment is
attributed to that team member.

## Scripts (repo root)

| Script | What it does |
|---|---|
| `npm run dev` | API (`node --watch`) and Vite dev server together |
| `npm run seed` | Resets the database to the demo data set (refuses when `NODE_ENV=production`) |
| `npm test` | All test suites: shared, server, client |
| `npm run lint` | ESLint over the whole repo |
| `npm run build` | Production build of the client into `client/dist` |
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

## Project structure

```
shared/   @opsdesk/shared: enums and Zod schemas used by BOTH the API and the forms
server/   Express API
  src/app.js              builds the app (no listen), so tests drive it with supertest
  src/server.js           env → DB → listen, graceful shutdown
  src/middleware/         validate (Zod), actor (X-User-Id), errorHandler, notFound, rateLimit
  src/models/             TeamMember, Incident, Comment, Activity, Counter
  src/modules/<feature>/  routes → controller (HTTP only) → service (rules, activity log)
  src/seed/               deterministic demo data
  test/                   API, service, model and middleware tests (in-memory MongoDB)
client/   React SPA
  src/api/                fetch wrapper + one module per resource
  src/hooks/              TanStack Query hooks, URL filters, current user
  src/components/         layout, ui kit, incidents, dashboard
  src/pages/              Dashboard, IncidentList, IncidentCreate, IncidentDetail, NotFound
```

## REST API (`/api/v1`)

Success responses are `{ "data": …, "meta"?: … }`; errors are
`{ "error": { "code", "message", "details"? } }`. Writes need an `X-User-Id` header naming an
active team member.

| Method | Path | Notes |
|---|---|---|
| GET | `/health` | `{ status, db, uptimeSeconds }` |
| GET | `/team-members` | Active members, by name |
| POST | `/team-members` | `{ name, email, role? }` → 201; duplicate email → 409 |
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
`CONFLICT` (409), `PAYLOAD_TOO_LARGE` (413), `RATE_LIMITED` (429), `INTERNAL_ERROR` (500; the
stack trace is included only in development).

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
| **Soft delete** | Incident tools keep their audit trail. Deleted incidents disappear from every list, lookup and stat. |
| **Activity as its own append-only collection** | Comments and history grow without limit, so they are not embedded in the incident. A PATCH is diffed and logged as one entry per kind of change (status, severity, assignment, other edits). Assignee changes keep a `{ id, name }` snapshot. |
| **Counter collection for `INC-xxxx`** | An atomic `$inc` upsert gives readable, unique, sequential keys. |
| **Regex search, not `$text`** | `$text` cannot match partial words. User input is regex-escaped. This is fine at this scale (see limitations). |
| **One `$facet` aggregation for the dashboard** | All the numbers come from one round trip over one consistent snapshot. |
| **Filters in the URL** | Views are shareable and reload-safe, and the back button works. |
| **Optimistic status and severity changes** | Triage feels instant. A failed change rolls back and shows a toast. Assignee changes wait for the server, which returns the member's name. |
| **Express 5** | Async errors reach the error handler without wrappers. |

## Testing

```bash
npm test
```

- **shared** (21): schema rules, coercion, strictness
- **server** (88): every endpoint (happy paths and 400/404/409/413), search, filter, sort and
  pagination, the activity diff, stats against a fixed fixture, the seed, models and middleware.
  Runs against `mongodb-memory-server`, so no database is needed. The first run downloads a
  `mongod` binary.
- **client** (51): the API client, URL filters, list, create and edit forms (client and server
  validation), the detail page (inline triage with rollback, comments, timeline, delete), the
  dashboard, the "Acting as" selector, the UI kit, and the error boundary. `fetch` is mocked by a
  small in-test router.

## Known limitations and trade-offs

- **No authentication or authorisation** (see above). Keep the API off the public internet:
  anyone who can reach it can create team members (`POST /team-members` is open so the first
  member can be added) and can read the team list, including emails. Emails are left out of
  incident, comment and activity responses.
- **Behind a reverse proxy, set Express `trust proxy`** to the exact hop count. Otherwise every
  client shares one write rate-limit bucket (the proxy's IP). It is not set here because the
  right value depends on the deployment. Read requests are not rate-limited.
- **The local MongoDB has no login.** `docker-compose.yml` binds it to `127.0.0.1` only.
- **No multi-document transactions** (they need a replica set). The activity entry is written
  right after the incident change, so a crash between the two writes could lose one log entry.
- **Regex search is not indexed.** That is fine for thousands of incidents; at larger scale,
  switch to Atlas Search or a `$text` index (the change is confined to `buildListFilter`).
- **Offset pagination**, which can skip or repeat rows if data changes between pages.
- **The dashboard polls every 60 s.** There are no websockets.
- Times on the 7-day chart are grouped by **UTC** day.
