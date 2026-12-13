import { Router } from "express";
import { query, one } from "../db.js";
import { requireAuth } from "../lib/auth.js";
import { validate, intParam, forbidden, badRequest } from "../lib/http.js";
import { PERSON_COLUMNS, pickPerson } from "../lib/people.js";
import { PROJECT_STATUS, ACCESSIBLE_PROJECTS_SQL, getProjectForUser, projectMemberIds } from "../lib/domain.js";

const router = Router();

const PROJECT_SELECT = `
  p.id, p.name, p.description, p.status, p.start_date AS startDate, p.due_date AS dueDate,
  p.owner_id AS ownerId, p.created_at AS createdAt, p.updated_at AS updatedAt,
  s.id AS startupId, s.name AS startupName, s.logo_color AS startupColor,
  (SELECT COUNT(*) FROM milestones m WHERE m.project_id = p.id) AS milestoneCount,
  (SELECT COUNT(*) FROM milestones m WHERE m.project_id = p.id AND m.status = 'Completed') AS completedCount`;

function shape(r) {
  const total = Number(r.milestoneCount);
  const done = Number(r.completedCount);
  const { startupId, startupName, startupColor, milestoneCount, completedCount, ...rest } = r;
  return {
    ...rest,
    startup: startupId ? { id: startupId, name: startupName, logoColor: startupColor } : null,
    milestones: { total, completed: done },
    // Progress comes from milestones; a project with none uses its status.
    progress: total ? Math.round((done / total) * 100) : r.status === "Completed" ? 100 : 0,
  };
}

const projectSchema = {
  name: { type: "string", required: true, min: 2, max: 150 },
  description: { type: "string", max: 2000 },
  status: { type: "string", enum: PROJECT_STATUS },
  startDate: { type: "date" },
  dueDate: { type: "date" },
  startupId: { type: "int", min: 1 },
};

/** A project can only be linked to a startup the user is an active member of. */
async function assertCanLinkStartup(startupId, userId) {
  if (!startupId) return;
  const ok = await one(
    "SELECT 1 AS ok FROM startup_members WHERE startup_id = ? AND user_id = ? AND status = 'active'",
    [startupId, userId]
  );
  if (!ok) throw forbidden("You can only link projects to startups you are on.");
}

function assertDates(d) {
  if (d.startDate && d.dueDate && d.dueDate < d.startDate) throw badRequest("Due date can't be before the start date.");
}

// GET /api/projects?status=
router.get("/", requireAuth, async (req, res) => {
  const params = [req.user.id, req.user.id];
  let filter = "";
  if (req.query.status) { filter = "AND p.status = ?"; params.push(String(req.query.status)); }
  const rows = await query(
    `SELECT ${PROJECT_SELECT} FROM projects p LEFT JOIN startups s ON s.id = p.startup_id
     WHERE p.id IN (${ACCESSIBLE_PROJECTS_SQL}) ${filter}
     ORDER BY FIELD(p.status, 'In Progress', 'Planning', 'On Hold', 'Completed'), p.due_date IS NULL, p.due_date`,
    params
  );
  res.json({ projects: rows.map(shape) });
});

// GET /api/projects/:id  (includes members for the assignee picker)
router.get("/:id", requireAuth, async (req, res) => {
  const project = await getProjectForUser(intParam(req.params.id), req.user);
  const row = await one(
    `SELECT ${PROJECT_SELECT} FROM projects p LEFT JOIN startups s ON s.id = p.startup_id WHERE p.id = ?`,
    [project.id]
  );
  const ids = await projectMemberIds(project);
  const members = await query(`SELECT ${PERSON_COLUMNS("p", "m")} FROM profiles p WHERE p.user_id IN (?)`, [ids]);
  res.json({
    project: {
      ...shape(row),
      isOwner: project.owner_id === req.user.id,
      members: members.map((m) => pickPerson(m, "m")),
    },
  });
});

// POST /api/projects
router.post("/", requireAuth, async (req, res) => {
  const d = validate(req.body, projectSchema);
  assertDates(d);
  await assertCanLinkStartup(d.startupId, req.user.id);
  const r = await query(
    `INSERT INTO projects (owner_id, startup_id, name, description, status, start_date, due_date)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [req.user.id, d.startupId ?? null, d.name, d.description ?? null, d.status ?? "Planning", d.startDate ?? null, d.dueDate ?? null]
  );
  res.status(201).json({ id: r.insertId });
});

// PUT /api/projects/:id — any project member can edit; null clears a field
router.put("/:id", requireAuth, async (req, res) => {
  const project = await getProjectForUser(intParam(req.params.id), req.user);
  const d = validate(req.body, projectSchema, { partial: true });
  assertDates(d);
  if ("startupId" in d && d.startupId !== project.startup_id) await assertCanLinkStartup(d.startupId, req.user.id);

  const columns = { name: "name", description: "description", status: "status", startDate: "start_date", dueDate: "due_date", startupId: "startup_id" };
  const sets = [];
  const params = [];
  for (const [key, col] of Object.entries(columns)) {
    if (key in d) { sets.push(`${col} = ?`); params.push(d[key]); }
  }
  if (sets.length) await query(`UPDATE projects SET ${sets.join(", ")} WHERE id = ?`, [...params, project.id]);
  res.json({ id: project.id });
});

// DELETE /api/projects/:id — owner only
router.delete("/:id", requireAuth, async (req, res) => {
  const project = await getProjectForUser(intParam(req.params.id), req.user);
  if (project.owner_id !== req.user.id && req.user.role !== "admin") throw forbidden("Only the project owner can delete it.");
  await query("DELETE FROM projects WHERE id = ?", [project.id]);
  res.json({ ok: true });
});

export default router;
