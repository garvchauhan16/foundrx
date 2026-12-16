# FOUNDRX

Find a co-founder, form a team around a startup idea, and ship the first version together.

FOUNDRX matches students and early builders by skills, interests and availability. Once they're connected it gives them what they need to work together: startup listings and applications, teams, projects with milestones, direct messages, notifications and analytics, plus tools for the first conversations (a founder quiz, an equity calculator, question kits).

Front End Engineering-II project, rebuilt from scratch. [AUDIT.md](AUDIT.md) lists every bug found in the original version and how this one fixes it.

**Stack:** React 19 + Vite + React Router · Motion (Framer Motion) · Express 5 · MySQL 8 (your local server, managed with MySQL Workbench) · plain CSS with a light/dark "Paper & Ember" design system.

---

## Quick start (macOS)

Requirements: Node.js 20 or newer, and a **MySQL 8 server running on your machine**: the same one MySQL Workbench connects to (Workbench's "Local instance"). No Docker needed.

```bash
npm run setup      # install all dependencies and create server/.env with random secrets
```

Open `server/.env` and set `DB_PASSWORD` to your local MySQL password (the one you type when connecting in Workbench). `DB_USER` is `root` by default.

Then load the database. Either from the terminal:

```bash
npm run db:reset   # creates the foundrx_app database, loads the schema and the demo data
```

or from Workbench: connect to your local instance, choose **File → Open SQL Script…**, open `server/database/schema.sql` and run it (lightning-bolt button), then do the same with `server/database/seed.sql`.

```bash
npm run dev        # API on http://localhost:5050 and the app on http://localhost:5173
```

The project's tables live in a database called **`foundrx_app`**, so they never mix with any other schema you already have in Workbench. `db:reset` only drops and recreates tables inside `foundrx_app`.

Open http://localhost:5173 and click **Explore with the demo account**, or sign in with:

| Email | Password |
| --- | --- |
| `demo@foundrx.com` | `password123` |

All ten seeded users (`alex@foundrx.com`, `priya@foundrx.com`, …) use the same password, so you can sign in as someone else to see the other side of an application, invite or conversation.

### Useful commands

| Command | What it does |
| --- | --- |
| `npm run db:reset` | Drops every table in `foundrx_app` and reloads the schema and demo data. Run this before a demo. |
| `npm run db:migrate` | Applies new schema changes (`server/database/migrations/`) to your existing database **and keeps your data**. Use this after pulling an update, instead of `db:reset`. |
| `npm run build` | Builds the frontend into `client/dist`. |
| `npm start` | Runs the API only. If `client/dist` exists it also serves the built app, so production is a single server. |

The API listens on **5050** because macOS uses 5000 for AirPlay. MySQL is expected on its default port **3306**.

---

## Features

- **Explorable dashboard:** instead of one long page, the dashboard is a small world to poke around in:
  - a hero with your *next best move*, founder level (XP) and quick stats
  - a **founder journey** map (Profile → Network → Team → Build → Ship) you can click through
  - **Discover / Plan / Progress** tabs: a swipeable deck of builders, startups that fit you, skill gaps on your teams, a 7-day week strip, and an achievements wall
- **Swipe to discover:** drag a card right to connect (with a note and suggested openers), left to skip. Arrow keys work too. The Builders page has the same Grid / Swipe switch, plus skill-area pills.
- **Skill radar:** on builder profiles and startups, a radar chart shows how your skills and theirs add up across Engineering, Design, Product, Business and Marketing, and which areas the pair still lacks.
- **Compare:** pick two builders and see side by side who fills the gaps in your skills.
- **Saved:** a heart on every builder and startup card keeps a shortlist.
- **Startup fit:** every startup shows how well your skills fit, with reasons and the skills the team still needs.
- **Connection notes:** requests can carry a personal note (up to 280 characters).
- **Founder toolkit:** a founder-type quiz, an equity-split calculator with a vesting timeline, and a first-call question kit with flip cards. Also on the landing page for signed-out visitors.
- **Milestone board:** drag cards between To do, In progress and Done (the list view is still there), and start new projects from templates (MVP in 6 weeks, Hackathon weekend, Landing page and validation, Launch campaign).
- **⌘K command palette and product tour:** jump to any page, builder or startup from the keyboard; a short guided tour runs on first visit and can be replayed from the `?` button.
- **Landing page:** an interactive "Match Lab" that re-ranks sample builders as you change your answers, a scroll-driven four-step story, and the founder quiz.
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
│       ├── lib/                api client, formatting, skills, gamification, toolkit content
│       ├── context/            AuthContext, AppContext (theme, toast, metadata), SavedContext
│       ├── hooks/              useFetch, useDebounce, useInterval, useAction
│       ├── components/         UI kit, app shell, cards, deck, radar, journey map, board, palette, tour
│       ├── pages/              one file per screen
│       └── styles/             base tokens, components, layout, landing, features
├── server/                     Express API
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

**Accounts are stored in MySQL.** Registering writes a row to `users` (email + bcrypt hash) and `profiles`. Signing in again looks that row up by email, so you always get the same account, with its profile, connections and messages. The cookie only keeps you signed in for 7 days.

**Continue with Google / GitHub.** Both buttons on the login and sign-up pages use the standard OAuth "authorization code" flow (`server/src/routes/oauth.js`). The first time someone uses a provider, an account is created from their verified email (with no password); the link is stored in `oauth_identities`, so the next sign-in finds the same account. A `state` value in a short-lived cookie blocks forged callbacks. If the email already belongs to an account that was created with a password, it is **not** linked automatically: sign-up doesn't verify email ownership, so linking would let someone who pre-registered your address take over your social login. Sign in with the password first. People who joined with a provider can add a password under Settings. Apple isn't included because "Sign in with Apple" needs a paid Apple Developer account and an HTTPS domain, and can't run on localhost.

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

**Database.** 19 tables with foreign keys and `ON DELETE CASCADE`. ENUM values are checked before they reach MySQL. A connection is stored once per pair (`user_low < user_high`, enforced by a CHECK constraint), so duplicate requests in opposite directions are impossible. Lists are filtered and paginated in SQL.

### API overview

All routes are under `/api` and need a session unless marked public.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register` · `POST /auth/check-email` (public) · `POST /auth/login` · `POST /auth/demo-login` · `GET /auth/oauth/:provider` + `/callback` (Google, GitHub) · `POST /auth/logout` · `GET /auth/me` (public) · `PUT /auth/profile` · `PUT /auth/password` · `POST/DELETE /auth/avatar` · `DELETE /auth/account` |
| Meta | `GET /meta` (public): skills, interests, industries, enum values |
| Builders | `GET /builders?search&skill&interest&category&availability&sort&page` · `GET /builders/:id` |
| Startups | `GET /startups?search&industry&stage&skill&mine` · `GET/PUT/DELETE /startups/:id` · `POST /startups` |
| Applications | `GET /applications?type=sent\|received` · `POST /applications` · `PATCH /applications/:id` · `DELETE /applications/:id` |
| Bookmarks | `GET /bookmarks` · `GET /bookmarks/ids` · `PUT/DELETE /bookmarks/:kind/:id` (`kind` = `builder` or `startup`) |
| Insights | `GET /insights`: startups that fit you, and skill gaps on your teams with builders who could fill them |
| Connections | `GET /connections` · `POST /connections` (optional `note`) · `PATCH /connections/:id/accept` · `DELETE /connections/:id` |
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
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3306` | The local MySQL server that Workbench connects to |
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | `root` / *(yours)* / `foundrx_app` | Set `DB_PASSWORD` to your MySQL password. `server/.env` is git-ignored; never commit it |
| `SESSION_SECRET` | random | Required, at least 32 characters |
| `ENABLE_DEMO_LOGIN` | `true` | Set to `false` to turn off one-click demo login |
| `NODE_ENV` | `development` | `production` marks the session cookie `Secure` |
| `APP_URL` | `http://localhost:5173` | Public address of the site; used to build the OAuth callback URLs. On Vercel it falls back to the deployment domain |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | *(empty)* | Optional. Turns on "Continue with Google" |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | *(empty)* | Optional. Turns on "Continue with GitHub" |

### Setting up Google / GitHub sign-in

The buttons are always visible; until a provider's keys are set, clicking it shows "isn't set up on this server yet". You create the keys yourself (free), then put them in `server/.env` and restart `npm run dev`. The callback (redirect) URL must match exactly:

| Provider | Where to create the app | Callback URL for local development |
| --- | --- | --- |
| **GitHub** (2 minutes) | [github.com/settings/developers](https://github.com/settings/developers) → OAuth Apps → New OAuth App | `http://localhost:5173/api/auth/oauth/github/callback` |
| **Google** | [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → Create credentials → OAuth client ID → Web application (set up the consent screen first; while it is in "Testing", add your Google address as a test user) | `http://localhost:5173/api/auth/oauth/google/callback` (add under *Authorised redirect URIs*) |

For a deployed site, add a second callback using your real domain (`https://your-site.vercel.app/api/auth/oauth/<provider>/callback`) and set `APP_URL` to that domain.

## Deploying to Vercel

`vercel.json` builds the React app from `client/` and runs the Express API as a Vercel Function (`api/index.mjs`), so the site and `/api` share one domain.

1. Create a hosted MySQL database (e.g. TiDB Cloud Serverless) and load the schema and demo data from your machine:
   put its details in `server/.env` (with `DB_SSL=true`), then run `npm run db:reset` in `server/`.
2. Import the GitHub repo in Vercel (Add New → Project). Leave the build settings as they are; `vercel.json` sets them.
3. In the project's Storage tab, create a **Blob** store and connect it, for avatar uploads.
4. Add environment variables: `NODE_ENV=production`, `SESSION_SECRET`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`, and optionally `ENABLE_DEMO_LOGIN`, `APP_URL` and the `GOOGLE_*` / `GITHUB_*` keys.
5. Deploy. Every push to `main` redeploys.
