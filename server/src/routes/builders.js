import { Router } from "express";
import { query, one } from "../db.js";
import { requireAuth } from "../lib/auth.js";
import { intParam, notFound } from "../lib/http.js";
import { PROFILE_SELECT, shapeProfile, getProfile, skillCategories, compatibility } from "../lib/people.js";

const router = Router();

/** Map of otherUserId -> { id, status, direction } for the current user. */
async function connectionMap(userId) {
  const rows = await query(
    "SELECT id, user_low, user_high, requested_by, status FROM connections WHERE user_low = ? OR user_high = ?",
    [userId, userId]
  );
  const map = new Map();
  for (const r of rows) {
    const other = r.user_low === userId ? r.user_high : r.user_low;
    map.set(other, {
      id: r.id,
      status: r.status,
      direction: r.status === "pending" ? (r.requested_by === userId ? "outgoing" : "incoming") : null,
    });
  }
  return map;
}

// GET /api/builders?search=&skill=&interest=&availability=&sort=match|recent|name&page=1&limit=12
router.get("/", requireAuth, async (req, res) => {
  const { search, skill, interest, availability, category, sort = "match" } = req.query;
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(48, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));

  const where = ["u.id <> ?", "p.onboarding_completed = TRUE"];
  const params = [req.user.id];

  if (search) {
    where.push("(p.full_name LIKE ? OR p.headline LIKE ? OR p.college LIKE ? OR p.bio LIKE ?)");
    const term = `%${String(search).slice(0, 80)}%`;
    params.push(term, term, term, term);
  }
  if (availability) {
    where.push("p.availability = ?");
    params.push(String(availability));
  }
  if (skill) {
    where.push("EXISTS (SELECT 1 FROM user_skills us JOIN skills s ON s.id = us.skill_id WHERE us.user_id = u.id AND s.name = ?)");
    params.push(String(skill));
  }
  if (category) {
    where.push("EXISTS (SELECT 1 FROM user_skills us JOIN skills s ON s.id = us.skill_id WHERE us.user_id = u.id AND s.category = ?)");
    params.push(String(category));
  }
  if (interest) {
    where.push("EXISTS (SELECT 1 FROM user_interests ui JOIN interests i ON i.id = ui.interest_id WHERE ui.user_id = u.id AND i.name = ?)");
    params.push(String(interest));
  }

  const rows = await query(
    `SELECT ${PROFILE_SELECT} FROM users u JOIN profiles p ON p.user_id = u.id
     WHERE ${where.join(" AND ")}`,
    params
  );

  const [me, categories, connections] = await Promise.all([
    getProfile(req.user.id),
    skillCategories(),
    connectionMap(req.user.id),
  ]);

  let builders = rows.map((r) => {
    const b = shapeProfile(r);
    return { ...b, match: compatibility(me, b, categories), connection: connections.get(b.id) ?? null };
  });

  if (sort === "recent") builders.sort((a, b) => new Date(b.joinedAt) - new Date(a.joinedAt));
  else if (sort === "name") builders.sort((a, b) => a.name.localeCompare(b.name));
  else builders.sort((a, b) => b.match.score - a.match.score || a.name.localeCompare(b.name));

  const total = builders.length;
  builders = builders.slice((page - 1) * limit, page * limit);
  res.json({ builders, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
});

// GET /api/builders/:id
router.get("/:id", requireAuth, async (req, res) => {
  const id = intParam(req.params.id);
  const builder = await getProfile(id);
  if (!builder) throw notFound("Builder not found.");

  const [me, categories, connections, startups] = await Promise.all([
    getProfile(req.user.id),
    skillCategories(),
    connectionMap(req.user.id),
    query(
      `SELECT s.id, s.name, s.tagline, s.stage, s.industry, s.logo_color AS logoColor, sm.role
       FROM startup_members sm JOIN startups s ON s.id = sm.startup_id
       WHERE sm.user_id = ? AND sm.status = 'active' ORDER BY s.created_at DESC`,
      [id]
    ),
  ]);

  const isSelf = id === req.user.id;
  const email = isSelf || connections.get(id)?.status === "accepted"
    ? (await one("SELECT email FROM users WHERE id = ?", [id])).email
    : null;

  res.json({
    builder: {
      ...builder,
      email, // only visible to accepted connections
      startups,
      isSelf,
      match: isSelf ? null : compatibility(me, builder, categories),
      connection: connections.get(id) ?? null,
    },
  });
});

export default router;
