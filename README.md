# FOUNDRX

Find a co-founder, form a team around a startup idea, and ship the first version together.

FOUNDRX matches students and early builders by skills, interests and availability. Once they're connected it gives them what they need to work together: startup listings and applications, teams, projects with milestones, direct messages, notifications and analytics.

Front End Engineering-II project, rebuilt from scratch. [AUDIT.md](AUDIT.md) lists every bug found in the original version and how this one fixes it.

**Stack:** React 19 + Vite + React Router · Express 5 · MySQL 8.4 (Docker) · plain CSS with a light/dark design system.

---

## Quick start (macOS)

Requirements: Node.js 20 or newer and Docker Desktop.

```bash
npm run setup      # install all dependencies and create server/.env with random secrets
```

```bash
npm run db:up      # start MySQL in Docker; loads the schema and demo data on first run
```

```bash
npm run dev        # API on http://localhost:5050 and the app on http://localhost:5173
```

Open http://localhost:5173 and click **Explore with the demo account**, or sign in with:

| Email | Password |
| --- | --- |
| `demo@foundrx.com` | `password123` |

All ten seeded users (`alex@foundrx.com`, `priya@foundrx.com`, …) use the same password, so you can sign in as someone else to see the other side of an application, invite or conversation.

### Useful commands

| Command | What it does |
| --- | --- |
| `npm run db:reset` | Drops every table and reloads the schema and demo data. Run this before a demo. |
| `npm run db:down` | Stops the MySQL container. Data is kept in a Docker volume. |
| `npm run build` | Builds the frontend into `client/dist`. |
| `npm start` | Runs the API only. If `client/dist` exists it also serves the built app, so production is a single server. |

The API listens on **5050** because macOS uses 5000 for AirPlay. MySQL is published on host port **3307** so it won't clash with a local MySQL install.

---

## Features

- **Real emails only:** sign-up rejects addresses that can't belong to a real person:
  - placeholder and example addresses (`someone@fake.com`, `hello@test.com`, `me@example.com`, `asdf@…`)
  - disposable inboxes (Mailinator, Yopmail, 10MinuteMail and thousands more, via the `mailchecker` list)
  - domains that can't receive email (checked live with a DNS MX lookup)
  - common typos (`gmial.com` gets a "Did you mean gmail.com?" fix)

  The form checks as soon as you leave the email field, and the server checks again on submit. See `server/src/lib/emailCheck.js`.
- **Onboarding:** a three-step profile covering the basics, then skills, then interests and goals.
- **Discover builders:** search and filter by skill, interest and availability, sorted by compatibility. Each score lists its reasons (shared interests, complementary skills, matching schedule). The score is computed once on the server, so every page shows the same number.
- **Connections:** send, accept, decline or cancel requests. Email addresses are only visible to accepted connections.
- **Startups:** list a startup with its problem, solution, stage, needed skills and open roles, with a live preview while you write it. Browse and filter other people's startups.
- **Applications:** apply for a role. The founder accepts or rejects; accepting adds the applicant to the team automatically. You can withdraw an application and re-apply later.
- **Teams:** invite connections to a startup's team, change roles, remove members, or leave.
- **Projects and milestones:** projects can be linked to a startup so the whole team can see them. Milestones have priority, assignee and due date; clicking the status cycles it. Team members get a notification when a milestone is completed or assigned to them.
- **Messages:** one-to-one chat between connections, with unread counts and polling for new messages.
- **Notifications:** a feed with read/unread, mark all as read and clear all. Clicking a notification opens the related page.
- **Analytics:** completion rate, overdue work, milestones completed per week (last 8 weeks), and breakdowns of projects, milestones and applications.
- **Profile:** avatar upload (cropped and resized in the browser, checked on the server), skills, interests, goals and links.
- **Settings:** light/dark theme (follows the system until you choose one), change password, delete account.

---

## Project structure

```
FEE_Project/
├── client/                     React app (Vite)
│   ├── index.html              fonts + theme applied before first paint
│   └── src/
│       ├── main.jsx            router and context providers
│       ├── App.jsx             routes and auth guards
│       ├── lib/                api client, formatting helpers
│       ├── context/            AuthContext, AppContext (theme, toast, metadata)
│       ├── hooks/              useFetch, useDebounce, useInterval, useAction
│       ├── components/         UI kit, app shell, cards, project/milestone modals
│       ├── pages/              one file per screen
│       └── styles/             base tokens, components, layout, landing
├── server/                     Express API
│   ├── docker-compose.yml      MySQL 8.4
│   ├── database/               schema.sql, seed.sql
│   ├── scripts/db-reset.js
│   ├── uploads/avatars/        uploaded profile photos
│   └── src/
│       ├── app.js              middleware, routers, error handler
│       ├── config.js, db.js
│       ├── lib/                auth, validation, rate limiting, shared queries
│       └── routes/             one router per resource
├── scripts/setup-env.js        writes server/.env with random secrets
└── AUDIT.md                    review of the original project
```

---

## How it works

**Auth.** Login sets an HMAC-signed session token in an `httpOnly`, `SameSite=Lax` cookie, so JavaScript can't read it. Signatures are checked with `timingSafeEqual`, and the server won't start without a `SESSION_SECRET` of at least 32 characters. Passwords are hashed with bcrypt. Login, register and messaging are rate-limited.

**Same origin.** In development Vite proxies `/api` and `/uploads` to the API; in production Express serves the built app. Either way the browser only talks to one origin, so there is no CORS setup.

**Access control.** Every write checks ownership on the server:

| Resource | Who can change it |
| --- | --- |
| Startup | its founder |
| Application | the founder decides; the applicant can withdraw |
| Team | the founder invites, removes and changes roles; members can leave |
| Project | the owner, plus active team members of the linked startup |
| Milestone | members of its project |
| Messages | only between accepted connections |

The "which projects can I see" query is shared by projects, milestones and analytics, so their numbers always agree.

**Database.** 17 tables with foreign keys and `ON DELETE CASCADE`. ENUM values are checked before they reach MySQL. A connection is stored once per pair (`user_low < user_high`, enforced by a CHECK constraint), so duplicate requests in opposite directions are impossible. Lists are filtered and paginated in SQL.

### API overview

All routes are under `/api` and need a session unless marked public.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register` · `POST /auth/check-email` (public) · `POST /auth/login` · `POST /auth/demo-login` · `POST /auth/logout` · `GET /auth/me` (public) · `PUT /auth/profile` · `PUT /auth/password` · `POST/DELETE /auth/avatar` · `DELETE /auth/account` |
| Meta | `GET /meta` (public): skills, interests, industries, enum values |
| Builders | `GET /builders?search&skill&interest&availability&sort&page` · `GET /builders/:id` |
| Startups | `GET /startups?search&industry&stage&skill&mine` · `GET/PUT/DELETE /startups/:id` · `POST /startups` |
| Applications | `GET /applications?type=sent\|received` · `POST /applications` · `PATCH /applications/:id` · `DELETE /applications/:id` |
| Connections | `GET /connections` · `POST /connections` · `PATCH /connections/:id/accept` · `DELETE /connections/:id` |
| Teams | `GET /teams` · `POST /teams/:startupId/invites` · `POST /teams/:startupId/accept` · `PATCH/DELETE /teams/:startupId/members/:userId` |
| Projects | `GET/POST /projects` · `GET/PUT/DELETE /projects/:id` |
| Milestones | `GET /milestones?projectId&status&priority&mine` · `POST /milestones` · `PUT/DELETE /milestones/:id` · `PATCH /milestones/:id/status` |
| Messages | `GET /messages/threads` · `GET /messages/:userId?after=` · `POST /messages/:userId` |
| Notifications | `GET /notifications` · `GET /notifications/summary` · `PATCH /notifications/read-all` · `PATCH /notifications/:id/read` · `DELETE /notifications/:id` · `DELETE /notifications` |
| Analytics | `GET /analytics` |
| Health | `GET /health` (public) |

Errors always come back as `{ "error": "message" }` with the right status code: 400 for validation, 401, 403, 404, 409 for duplicates, 413, 429, and 503 if the database is down.

---

## What changed from the original

The full list with file references is in [AUDIT.md](AUDIT.md). The main fixes:

- **Security:**
  - Removed the localStorage login and register fallbacks, which stored plain-text passwords and allowed fake logins.
  - Added ownership checks to teams, projects and milestones, which anyone could previously edit.
  - Made the token comparison timing-safe and removed the hard-coded fallback secret.
  - Added rate limiting.
  - Made demo login something you can turn off.
  - Stopped shipping `.env` files.
- **Correctness:**
  - Withdrawing an application now works (the endpoint was missing).
  - Accepting an application now adds the person to the team.
  - Real team member lists.
  - Analytics numbers match the projects list.
  - Fields can be cleared.
  - Invalid ENUM values return 400 instead of 500.
  - No duplicate connections.
  - Milestone notifications go to the team.
  - Compatibility scores are the same everywhere.
- **Performance:** SQL pagination and aggregated queries instead of loading every row with N+1 queries.
- **New:** direct messaging, avatar upload, dark mode, a responsive layout, and teams linked to startups.

## Configuration

`server/.env` (created by `npm run setup`; template in `server/.env.example`):

| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `5050` | API port |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3307` | Use `3306` for a local MySQL install instead of Docker |
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | `root` / random / `foundrx` | Docker uses `DB_PASSWORD` as the MySQL root password |
| `SESSION_SECRET` | random | Required, at least 32 characters |
| `ENABLE_DEMO_LOGIN` | `true` | Set to `false` to turn off one-click demo login |
| `NODE_ENV` | `development` | `production` marks the session cookie `Secure` |

## Deploying to Vercel

`vercel.json` builds the React app from `client/` and runs the Express API as a Vercel Function (`api/index.mjs`), so the site and `/api` share one domain.

1. Create a hosted MySQL database (e.g. TiDB Cloud Serverless) and load the schema and demo data from your machine:
   put its details in `server/.env` (with `DB_SSL=true`), then run `npm run db:reset` in `server/`.
2. Import the GitHub repo in Vercel (Add New → Project). Leave the build settings as they are; `vercel.json` sets them.
3. In the project's Storage tab, create a **Blob** store and connect it, for avatar uploads.
4. Add environment variables: `NODE_ENV=production`, `SESSION_SECRET`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`, and optionally `ENABLE_DEMO_LOGIN`.
5. Deploy. Every push to `main` redeploys.
