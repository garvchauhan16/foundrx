# FOUNDRX: audit of the original project

This is a review of the original `foundrx (3).zip` (React 19 + Vite frontend, Express + MySQL backend), done before rebuilding it from scratch.
Each item notes where the problem lives in the original code and how the rebuild handles it.

## What the product does (features to keep)

- **Accounts:** register, log in, one-click demo login, log out, and onboarding (role, college, skills, interests, goals, availability).
- **Discover builders:** search and filter by skill, interest and availability, with a compatibility score and an explanation of the match.
- **Builder profiles:** open a profile and send a connection request.
- **Startups:** list them with search and filters, view details, and create, edit or delete your own. Each has required skills and open positions.
- **Applications:** apply to join a startup; the founder sees incoming applications and accepts or rejects them.
- **Connections:** send, accept, ignore and remove requests.
- **Founding team:** invite connections with a role, accept invites, and remove members.
- **Projects:** create, edit and delete them; progress is calculated from milestones.
- **Milestones:** create, edit and delete them, filter by priority and status, and cycle the status (Not Started → In Progress → Completed).
- **Notifications:** a feed, mark as read, mark all read, delete, and clear.
- **Analytics and dashboard:** counts for connections, applications, projects and milestones.
- **Settings:** theme (light or dark) and profile editing.

## Security bugs

| # | Where | Problem | Impact |
|---|---|---|---|
| S1 | `src/context/AuthContext.jsx` (register fallback) | When the API is down, the new user's **password is stored in plain text in localStorage**. | Anyone with access to the browser can read the password. |
| S2 | `AuthContext.jsx` (login fallback) | If the API fails with a network error or a 500, login is checked against localStorage instead of the server. | Login can be faked; the UI shows a "logged in" state the server never issued. |
| S3 | `server/src/routes/teams.js` `PATCH/DELETE /invites/:id` | There is no ownership check. Any logged-in user can accept **anyone's** invite or remove anyone from any team. | Authorization bypass (IDOR). |
| S4 | `routes/projects.js` `GET/PUT/DELETE /:id` | There is no membership check. | Any user can read, edit or delete any project. |
| S5 | `routes/milestones.js` `POST/PUT/PATCH/DELETE` | There is no check that the user belongs to the project. | Any user can add milestones to, or edit and delete them on, any project. |
| S6 | `middleware/auth.js` | The HMAC signature is compared with `!==`, which is not timing-safe, and a **hard-coded fallback secret** is used when `SESSION_SECRET` is missing. | Tokens can be forged if the env var is forgotten. |
| S7 | `routes/auth.js` `/login` | There is no rate limiting. | Passwords can be brute-forced. |
| S8 | Zip contents | `server/.env` with real DB credentials was shipped inside the zip. | Leaked credentials. |
| S9 | `routes/auth.js` `/demo-login` | It always issues a session for user id 1. | Acceptable for a demo, but it must be possible to turn off outside development. |

## Functional bugs

| # | Where | Problem |
|---|---|---|
| F1 | `pages/MyApplications.jsx` | It calls `DELETE /api/applications/:id` to withdraw an application, but **that endpoint does not exist** (404). The UI then quietly edits localStorage, so the withdrawal appears to work but nothing changes on the server. |
| F2 | `routes/applications.js` | Accepting an application doesn't add the applicant to the team or update `team_size`. |
| F3 | `routes/projects.js` | `teamMembers` is hard-coded to `[currentUser]`, so the team count is always 1. |
| F4 | `routes/analytics.js` | Projects and milestones are counted only through `project_members`, while the projects list also includes projects of startups you founded. The dashboard numbers don't match the Projects page. |
| F5 | `routes/projects.js`, `startups.js`, `milestones.js` updates | Updates use `COALESCE(?, col)`, so fields can never be **cleared** (for example, removing a due date or unlinking a startup). |
| F6 | `routes/auth.js` `PUT /profile` | `experience_level` and `availability` are MySQL ENUMs, but the input isn't checked; an unexpected value from the UI causes a 500 error. |
| F7 | `routes/builders.js` and `startups.js` lists | These load **every** row, run 2 extra queries per row (N+1), then paginate in JavaScript. `limit` has no upper bound. |
| F8 | `routes/builders.js` | `calculateCompatibility` is defined on the server but never used; the client calculates its own score with different logic, so the two can disagree. |
| F9 | `routes/milestones.js` toggle | The "completed" notification goes to whoever clicked, not to the project team. |
| F10 | `routes/connections.js` | Uniqueness only covers `(sender, receiver)`, so A→B and B→A can both exist if two requests race. |
| F11 | `routes/auth.js` register | The JWT stores the raw email rather than the normalized one, and email format is not validated. |
| F12 | Several pages | They fall back to localStorage demo data when the API fails, so a broken backend looks like it's working. |
| F13 | `routes/teams.js` | A team isn't linked to a startup, and every user gets a single team called "My Founding Team". |

## Project hygiene

- `node_modules/`, `dist/` and `.env` were included in the zip.
- The README and `generate_ppt.py` / `build_html_presentation.py` use hard-coded Windows paths (`E:\Website\...`).
- There are emoji icons throughout the UI and inline styles mixed with CSS classes.
- There is no backend validation layer and there are no tests.
- `seed.sql` says the demo user is `alex@example.com` in its header, but the README says `demo@foundrx.com`.
