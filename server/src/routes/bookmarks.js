import { Router } from "express";
import { query, one } from "../db.js";
import { requireAuth } from "../lib/auth.js";
import { intParam, notFound, badRequest } from "../lib/http.js";
import { PROFILE_SELECT, shapeProfile, getProfile, skillCategories, compatibility } from "../lib/people.js";
import { STARTUP_SELECT, shape as shapeStartup } from "../lib/startups.js";

const router = Router();

// Each kind maps to its own table so every saved row has a real foreign key.
const KINDS = {
  builder: { table: "saved_builders", column: "builder_id", exists: "SELECT id FROM users WHERE id = ?" },
  startup: { table: "saved_startups", column: "startup_id", exists: "SELECT id FROM startups WHERE id = ?" },
};
const kindOf = (value) => KINDS[value] ?? (() => { throw badRequest('Kind must be "builder" or "startup".'); })();

// GET /api/bookmarks -> { builders: [...with match], startups: [...] }, newest first
router.get("/", requireAuth, async (req, res) => {
  const me = req.user.id;
  const [builderRows, startupRows, myProfile, categories] = await Promise.all([
    query(
      `SELECT ${PROFILE_SELECT}, sb.created_at AS savedAt
       FROM saved_builders sb JOIN users u ON u.id = sb.builder_id JOIN profiles p ON p.user_id = u.id
       WHERE sb.user_id = ? ORDER BY sb.created_at DESC`,
      [me]
    ),
    query(
      `SELECT ${STARTUP_SELECT}, ss.created_at AS savedAt
       FROM saved_startups ss JOIN startups s ON s.id = ss.startup_id JOIN profiles fp ON fp.user_id = s.founder_id
       WHERE ss.user_id = ? ORDER BY ss.created_at DESC`,
      [me]
    ),
    getProfile(me),
    skillCategories(),
  ]);
  res.json({
    builders: builderRows.map((r) => {
      const b = shapeProfile(r);
      return { ...b, match: compatibility(myProfile, b, categories) };
    }),
    startups: startupRows.map(shapeStartup),
  });
});

// GET /api/bookmarks/ids -> { builders: [ids], startups: [ids] } (cheap; used to paint the heart buttons)
router.get("/ids", requireAuth, async (req, res) => {
  const [b, s] = await Promise.all([
    query("SELECT builder_id AS id FROM saved_builders WHERE user_id = ?", [req.user.id]),
    query("SELECT startup_id AS id FROM saved_startups WHERE user_id = ?", [req.user.id]),
  ]);
  res.json({ builders: b.map((r) => r.id), startups: s.map((r) => r.id) });
});

// PUT /api/bookmarks/:kind/:id — idempotent save
router.put("/:kind/:id", requireAuth, async (req, res) => {
  const kind = kindOf(req.params.kind);
  const id = intParam(req.params.id);
  if (req.params.kind === "builder" && id === req.user.id) throw badRequest("You can't save yourself.");
  if (!(await one(kind.exists, [id]))) throw notFound("Not found.");
  await query(`INSERT IGNORE INTO ${kind.table} (user_id, ${kind.column}) VALUES (?, ?)`, [req.user.id, id]);
  res.json({ saved: true });
});

// DELETE /api/bookmarks/:kind/:id
router.delete("/:kind/:id", requireAuth, async (req, res) => {
  const kind = kindOf(req.params.kind);
  await query(`DELETE FROM ${kind.table} WHERE user_id = ? AND ${kind.column} = ?`, [req.user.id, intParam(req.params.id)]);
  res.json({ saved: false });
});

export default router;
