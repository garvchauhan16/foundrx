import { Router } from "express";
import { query, one } from "../db.js";
import { requireAuth } from "../lib/auth.js";
import { ACCESSIBLE_PROJECTS_SQL } from "../lib/domain.js";

const router = Router();
const n = (v) => Number(v || 0);

// GET /api/analytics — every number uses the same "projects I can access" rule as the Projects page (bug F4).
router.get("/", requireAuth, async (req, res) => {
  const me = req.user.id;
  const access = [me, me];

  const [connections, sent, received, projects, milestones, weekly, startups, upcoming] = await Promise.all([
    one(
      `SELECT SUM(status = 'accepted') AS accepted,
              SUM(status = 'pending' AND requested_by <> ?) AS incoming,
              SUM(status = 'pending' AND requested_by = ?) AS outgoing
       FROM connections WHERE user_low = ? OR user_high = ?`,
      [me, me, me, me]
    ),
    one(
      `SELECT COUNT(*) AS total, SUM(status = 'pending') AS pending, SUM(status = 'accepted') AS accepted, SUM(status = 'rejected') AS rejected
       FROM applications WHERE applicant_id = ? AND status <> 'withdrawn'`,
      [me]
    ),
    one(
      `SELECT COUNT(*) AS total, SUM(a.status = 'pending') AS pending
       FROM applications a JOIN startups s ON s.id = a.startup_id
       WHERE s.founder_id = ? AND a.status <> 'withdrawn'`,
      [me]
    ),
    query(`SELECT status, COUNT(*) AS c FROM projects WHERE id IN (${ACCESSIBLE_PROJECTS_SQL}) GROUP BY status`, access),
    one(
      `SELECT COUNT(*) AS total, SUM(status = 'Completed') AS completed, SUM(status = 'In Progress') AS inProgress,
              SUM(status = 'Not Started') AS notStarted,
              SUM(priority = 'High' AND status <> 'Completed') AS highOpen,
              SUM(due_date < CURDATE() AND status <> 'Completed') AS overdue,
              SUM(assignee_id = ? AND status <> 'Completed') AS assignedToMe
       FROM milestones WHERE project_id IN (${ACCESSIBLE_PROJECTS_SQL})`,
      [me, ...access]
    ),
    // Milestones completed per week, last 8 weeks
    query(
      `SELECT FLOOR(DATEDIFF(CURDATE(), updated_at) / 7) AS weeksAgo, COUNT(*) AS c FROM milestones
       WHERE project_id IN (${ACCESSIBLE_PROJECTS_SQL}) AND status = 'Completed'
         AND updated_at >= DATE_SUB(CURDATE(), INTERVAL 55 DAY)
       GROUP BY weeksAgo`,
      access
    ),
    one("SELECT COUNT(*) AS c FROM startup_members WHERE user_id = ? AND status = 'active'", [me]),
    query(
      `SELECT m.id, m.title, m.due_date AS dueDate, m.priority, m.status, p.id AS projectId, p.name AS projectName
       FROM milestones m JOIN projects p ON p.id = m.project_id
       WHERE m.project_id IN (${ACCESSIBLE_PROJECTS_SQL}) AND m.status <> 'Completed' AND m.due_date IS NOT NULL
       ORDER BY m.due_date LIMIT 5`,
      access
    ),
  ]);

  // Build the 8-week series in JS so weeks with zero completions still appear.
  const byWeek = new Map(weekly.map((w) => [n(w.weeksAgo), n(w.c)]));
  const weeks = [];
  for (let i = 7; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i * 7 - 6); // start of that 7-day window
    weeks.push({ weekStart: d.toISOString().slice(0, 10), completed: byWeek.get(i) ?? 0 });
  }

  const projectCounts = Object.fromEntries(projects.map((p) => [p.status, n(p.c)]));
  const msTotal = n(milestones.total);
  const msDone = n(milestones.completed);

  res.json({
    connections: { accepted: n(connections.accepted), incoming: n(connections.incoming), outgoing: n(connections.outgoing) },
    applications: {
      sent: { total: n(sent.total), pending: n(sent.pending), accepted: n(sent.accepted), rejected: n(sent.rejected) },
      received: { total: n(received.total), pending: n(received.pending) },
    },
    projects: {
      total: Object.values(projectCounts).reduce((a, b) => a + b, 0),
      planning: projectCounts.Planning ?? 0,
      inProgress: projectCounts["In Progress"] ?? 0,
      onHold: projectCounts["On Hold"] ?? 0,
      completed: projectCounts.Completed ?? 0,
    },
    milestones: {
      total: msTotal,
      completed: msDone,
      inProgress: n(milestones.inProgress),
      notStarted: n(milestones.notStarted),
      highOpen: n(milestones.highOpen),
      overdue: n(milestones.overdue),
      assignedToMe: n(milestones.assignedToMe),
      completionRate: msTotal ? Math.round((msDone / msTotal) * 100) : 0,
    },
    teams: n(startups.c),
    weekly: weeks,
    upcoming,
  });
});

export default router;
