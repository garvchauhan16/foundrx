// Shared business rules: access checks, notifications, tag syncing.
import { query, one } from "../db.js";
import { forbidden, notFound } from "./http.js";

export const STAGES = ["Idea", "Prototype", "MVP", "Launched", "Scaling"];
export const AVAILABILITY = ["Full-time", "Part-time", "Weekends", "Flexible"];
export const EXPERIENCE = ["Student", "Fresh Graduate", "1-2 years", "3-5 years", "5+ years"];
export const PROJECT_STATUS = ["Planning", "In Progress", "On Hold", "Completed"];
export const MILESTONE_STATUS = ["Not Started", "In Progress", "Completed"];
export const PRIORITY = ["Low", "Medium", "High"];

/** Ordered pair for the connections table (smaller id first). */
export const pair = (a, b) => (a < b ? [a, b] : [b, a]);

export async function areConnected(a, b) {
  const [low, high] = pair(a, b);
  const row = await one("SELECT status FROM connections WHERE user_low = ? AND user_high = ?", [low, high]);
  return row?.status === "accepted";
}

export async function displayName(userId) {
  const row = await one("SELECT full_name FROM profiles WHERE user_id = ?", [userId]);
  return row?.full_name || "Someone";
}

export async function notify(db, { userId, actorId = null, type, message, link = null }) {
  if (!userId || userId === actorId) return;
  await db.query(
    "INSERT INTO notifications (user_id, actor_id, type, message, link) VALUES (?, ?, ?, ?, ?)",
    [userId, actorId, type, message.slice(0, 255), link]
  );
}

// ---------------------------------------------------------------------------
// Startups
// ---------------------------------------------------------------------------
export async function getStartupOrThrow(id) {
  const s = await one("SELECT id, founder_id, name FROM startups WHERE id = ?", [id]);
  if (!s) throw notFound("Startup not found.");
  return s;
}

export function assertFounder(startup, user) {
  if (startup.founder_id !== user.id && user.role !== "admin") {
    throw forbidden("Only the founder can do this.");
  }
}

// ---------------------------------------------------------------------------
// Projects: the owner, or an active member of the linked startup, has access.
// ---------------------------------------------------------------------------
export const ACCESSIBLE_PROJECTS_SQL = `
  SELECT p.id FROM projects p
  WHERE p.owner_id = ?
     OR p.startup_id IN (SELECT startup_id FROM startup_members WHERE user_id = ? AND status = 'active')`;

export async function getProjectForUser(projectId, user) {
  const project = await one("SELECT id, owner_id, startup_id, name FROM projects WHERE id = ?", [projectId]);
  if (!project) throw notFound("Project not found.");
  if (user.role === "admin" || project.owner_id === user.id) return project;
  if (project.startup_id) {
    const member = await one(
      "SELECT 1 AS ok FROM startup_members WHERE startup_id = ? AND user_id = ? AND status = 'active'",
      [project.startup_id, user.id]
    );
    if (member) return project;
  }
  throw forbidden("You are not a member of this project.");
}

/** People on a project: the owner plus active startup members. */
export async function projectMemberIds(project) {
  const ids = new Set([project.owner_id]);
  if (project.startup_id) {
    const rows = await query(
      "SELECT user_id FROM startup_members WHERE startup_id = ? AND status = 'active'",
      [project.startup_id]
    );
    rows.forEach((r) => ids.add(r.user_id));
  }
  return [...ids];
}

// ---------------------------------------------------------------------------
// Tag syncing (skills / interests), creating catalogue entries when new
// ---------------------------------------------------------------------------
export async function syncTags(db, { table, catalog, ownerColumn, ownerId, tagColumn, names }) {
  await db.query(`DELETE FROM ${table} WHERE ${ownerColumn} = ?`, [ownerId]);
  if (!names.length) return;
  await db.query(`INSERT IGNORE INTO ${catalog} (name) VALUES ?`, [names.map((n) => [n])]);
  const rows = await db.query(`SELECT id FROM ${catalog} WHERE name IN (?)`, [names]);
  if (rows.length) {
    await db.query(`INSERT IGNORE INTO ${table} (${ownerColumn}, ${tagColumn}) VALUES ?`, [
      rows.map((r) => [ownerId, r.id]),
    ]);
  }
}
