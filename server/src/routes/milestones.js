import { Router } from "express";
import { query, one, transaction } from "../db.js";
import { requireAuth } from "../lib/auth.js";
import { validate, intParam, notFound, badRequest } from "../lib/http.js";
import { PERSON_COLUMNS, pickPerson, stripPerson } from "../lib/people.js";
import {
  MILESTONE_STATUS, PRIORITY, ACCESSIBLE_PROJECTS_SQL,
  getProjectForUser, projectMemberIds, displayName, notify,
} from "../lib/domain.js";

const router = Router();

const MILESTONE_SELECT = `
  m.id, m.project_id AS projectId, pr.name AS projectName, m.title, m.description,
  m.due_date AS dueDate, m.priority, m.status, m.created_at AS createdAt, m.updated_at AS updatedAt,
  ${PERSON_COLUMNS("ap", "assignee")}`;

const shape = (r) => {
  const assignee = pickPerson(r, "assignee");
  return { ...stripPerson(r, "assignee"), assignee };
};

const milestoneSchema = {
  projectId: { type: "int", required: true, min: 1 },
  title: { type: "string", required: true, min: 2, max: 180 },
  description: { type: "string", max: 2000 },
  dueDate: { type: "date" },
  priority: { type: "string", enum: PRIORITY },
  status: { type: "string", enum: MILESTONE_STATUS },
  assigneeId: { type: "int", min: 1 },
};

async function assertAssignee(project, assigneeId) {
  if (!assigneeId) return;
  const ids = await projectMemberIds(project);
  if (!ids.includes(assigneeId)) throw badRequest("The assignee must be a member of the project.");
}

/** Load a milestone and check the user can access its project. */
async function loadMilestone(id, user) {
  const m = await one("SELECT id, project_id, title, status FROM milestones WHERE id = ?", [id]);
  if (!m) throw notFound("Milestone not found.");
  const project = await getProjectForUser(m.project_id, user);
  return { milestone: m, project };
}

async function announceCompleted(db, project, milestone, actorId) {
  const name = await displayName(actorId);
  for (const userId of await projectMemberIds(project)) {
    await notify(db, {
      userId,
      actorId,
      type: "milestone_completed",
      message: `${name} completed "${milestone.title}" in ${project.name}.`,
      link: `/projects/${project.id}`,
    });
  }
}

// GET /api/milestones?projectId=&status=&priority=&mine=true
router.get("/", requireAuth, async (req, res) => {
  const where = [`m.project_id IN (${ACCESSIBLE_PROJECTS_SQL})`];
  const params = [req.user.id, req.user.id];
  const { projectId, status, priority, mine } = req.query;
  if (projectId) { where.push("m.project_id = ?"); params.push(intParam(projectId, "project id")); }
  if (status) { where.push("m.status = ?"); params.push(String(status)); }
  if (priority) { where.push("m.priority = ?"); params.push(String(priority)); }
  if (mine === "true") { where.push("m.assignee_id = ?"); params.push(req.user.id); }

  const rows = await query(
    `SELECT ${MILESTONE_SELECT}
     FROM milestones m
     JOIN projects pr ON pr.id = m.project_id
     LEFT JOIN profiles ap ON ap.user_id = m.assignee_id
     WHERE ${where.join(" AND ")}
     ORDER BY m.status = 'Completed', m.due_date IS NULL, m.due_date, FIELD(m.priority, 'High', 'Medium', 'Low')`,
    params
  );
  res.json({ milestones: rows.map(shape) });
});

// POST /api/milestones
router.post("/", requireAuth, async (req, res) => {
  const d = validate(req.body, milestoneSchema);
  const project = await getProjectForUser(d.projectId, req.user);
  await assertAssignee(project, d.assigneeId);
  const r = await query(
    `INSERT INTO milestones (project_id, title, description, due_date, priority, status, assignee_id, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [project.id, d.title, d.description ?? null, d.dueDate ?? null, d.priority ?? "Medium",
      d.status ?? "Not Started", d.assigneeId ?? null, req.user.id]
  );
  if (d.assigneeId && d.assigneeId !== req.user.id) {
    await notify({ query }, {
      userId: d.assigneeId,
      actorId: req.user.id,
      type: "milestone_assigned",
      message: `${await displayName(req.user.id)} assigned you "${d.title}".`,
      link: `/projects/${project.id}`,
    });
  }
  res.status(201).json({ id: r.insertId });
});

// PUT /api/milestones/:id — partial update
router.put("/:id", requireAuth, async (req, res) => {
  const { milestone, project } = await loadMilestone(intParam(req.params.id), req.user);
  const { projectId: _ignored, ...schema } = milestoneSchema; // moving between projects isn't allowed
  const d = validate(req.body, schema, { partial: true });
  if ("assigneeId" in d) await assertAssignee(project, d.assigneeId);

  const columns = { title: "title", description: "description", dueDate: "due_date", priority: "priority", status: "status", assigneeId: "assignee_id" };
  const sets = [];
  const params = [];
  for (const [key, col] of Object.entries(columns)) {
    if (key in d) { sets.push(`${col} = ?`); params.push(d[key]); }
  }
  await transaction(async (tx) => {
    if (sets.length) await tx.query(`UPDATE milestones SET ${sets.join(", ")} WHERE id = ?`, [...params, milestone.id]);
    if (d.status === "Completed" && milestone.status !== "Completed") {
      await announceCompleted(tx, project, { title: d.title ?? milestone.title }, req.user.id);
    }
  });
  res.json({ id: milestone.id });
});

// PATCH /api/milestones/:id/status  { status? } — set a status, or cycle to the next one if omitted
router.patch("/:id/status", requireAuth, async (req, res) => {
  const { milestone, project } = await loadMilestone(intParam(req.params.id), req.user);
  let { status } = validate(req.body ?? {}, { status: { type: "string", enum: MILESTONE_STATUS } });
  if (!status) {
    const next = { "Not Started": "In Progress", "In Progress": "Completed", Completed: "Not Started" };
    status = next[milestone.status];
  }
  await transaction(async (tx) => {
    await tx.query("UPDATE milestones SET status = ? WHERE id = ?", [status, milestone.id]);
    if (status === "Completed" && milestone.status !== "Completed") {
      await announceCompleted(tx, project, milestone, req.user.id);
    }
  });
  res.json({ id: milestone.id, status });
});

// DELETE /api/milestones/:id
router.delete("/:id", requireAuth, async (req, res) => {
  const { milestone } = await loadMilestone(intParam(req.params.id), req.user);
  await query("DELETE FROM milestones WHERE id = ?", [milestone.id]);
  res.json({ ok: true });
});

export default router;
