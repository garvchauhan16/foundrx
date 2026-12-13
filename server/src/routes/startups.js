import { Router } from "express";
import { query, one, transaction } from "../db.js";
import { requireAuth } from "../lib/auth.js";
import { validate, intParam, notFound, COLOR_RE, URL_RE } from "../lib/http.js";
import { PERSON_COLUMNS, pickPerson, stripPerson } from "../lib/people.js";
import { STAGES, getStartupOrThrow, assertFounder, syncTags } from "../lib/domain.js";
import { INDUSTRIES } from "./meta.js";

const router = Router();

const STARTUP_SELECT = `
  s.id, s.name, s.tagline, s.description, s.problem, s.solution, s.industry, s.stage,
  s.logo_color AS logoColor, s.website, s.created_at AS createdAt,
  ${PERSON_COLUMNS("fp", "founder")},
  (SELECT GROUP_CONCAT(sk.name ORDER BY sk.name SEPARATOR '||')
     FROM startup_skills ss JOIN skills sk ON sk.id = ss.skill_id WHERE ss.startup_id = s.id) AS skills,
  (SELECT GROUP_CONCAT(sp.title ORDER BY sp.id SEPARATOR '||')
     FROM startup_positions sp WHERE sp.startup_id = s.id) AS positions,
  (SELECT COUNT(*) FROM startup_members sm WHERE sm.startup_id = s.id AND sm.status = 'active') AS teamSize`;

function shape(row) {
  const founder = pickPerson(row, "founder");
  stripPerson(row, "founder");
  return {
    ...row,
    founder,
    skills: row.skills ? row.skills.split("||") : [],
    positions: row.positions ? row.positions.split("||") : [],
    teamSize: Number(row.teamSize),
  };
}

const startupSchema = {
  name: { type: "string", required: true, min: 2, max: 120 },
  tagline: { type: "string", required: true, min: 5, max: 200 },
  description: { type: "string", required: true, min: 20, max: 4000 },
  problem: { type: "string", max: 2000 },
  solution: { type: "string", max: 2000 },
  industry: { type: "string", required: true, enum: INDUSTRIES },
  stage: { type: "string", enum: STAGES },
  logoColor: { type: "string", pattern: COLOR_RE, message: "Pick a colour." },
  website: { type: "string", max: 255, pattern: URL_RE, message: "Must start with http:// or https://" },
  skills: { type: "array", max: 12, itemMax: 80 },
  positions: { type: "array", max: 8, itemMax: 120 },
};

// GET /api/startups?search=&industry=&stage=&skill=&mine=true&page=1&limit=12
router.get("/", requireAuth, async (req, res) => {
  const { search, industry, stage, skill, mine } = req.query;
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(48, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));

  const where = ["1=1"];
  const params = [];
  if (search) {
    const term = `%${String(search).slice(0, 80)}%`;
    where.push("(s.name LIKE ? OR s.tagline LIKE ? OR s.description LIKE ?)");
    params.push(term, term, term);
  }
  if (industry) { where.push("s.industry = ?"); params.push(String(industry)); }
  if (stage) { where.push("s.stage = ?"); params.push(String(stage)); }
  if (skill) {
    where.push("EXISTS (SELECT 1 FROM startup_skills ss JOIN skills sk ON sk.id = ss.skill_id WHERE ss.startup_id = s.id AND sk.name = ?)");
    params.push(String(skill));
  }
  if (mine === "true") {
    where.push("EXISTS (SELECT 1 FROM startup_members sm WHERE sm.startup_id = s.id AND sm.user_id = ? AND sm.status = 'active')");
    params.push(req.user.id);
  }

  const whereSql = where.join(" AND ");
  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM startups s WHERE ${whereSql}`, params);
  const rows = await query(
    `SELECT ${STARTUP_SELECT} FROM startups s JOIN profiles fp ON fp.user_id = s.founder_id
     WHERE ${whereSql} ORDER BY s.created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit]
  );

  res.json({ startups: rows.map(shape), total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
});

// GET /api/startups/:id
router.get("/:id", requireAuth, async (req, res) => {
  const id = intParam(req.params.id);
  const row = await one(
    `SELECT ${STARTUP_SELECT} FROM startups s JOIN profiles fp ON fp.user_id = s.founder_id WHERE s.id = ?`,
    [id]
  );
  if (!row) throw notFound("Startup not found.");
  const startup = shape(row);

  const [team, myApplication, myMembership] = await Promise.all([
    query(
      `SELECT sm.role, sm.status, ${PERSON_COLUMNS("p", "member")}
       FROM startup_members sm JOIN profiles p ON p.user_id = sm.user_id
       WHERE sm.startup_id = ? AND sm.status = 'active'
       ORDER BY sm.role = 'Founder' DESC, sm.created_at`,
      [id]
    ),
    one("SELECT id, status, position FROM applications WHERE startup_id = ? AND applicant_id = ?", [id, req.user.id]),
    one("SELECT role, status FROM startup_members WHERE startup_id = ? AND user_id = ?", [id, req.user.id]),
  ]);

  res.json({
    startup: {
      ...startup,
      team: team.map((m) => ({ ...pickPerson(m, "member"), role: m.role })),
      isFounder: startup.founder.id === req.user.id,
      myApplication,
      myMembership,
    },
  });
});

async function saveTags(tx, startupId, d) {
  if (d.skills) {
    await syncTags(tx, { table: "startup_skills", catalog: "skills", ownerColumn: "startup_id", ownerId: startupId, tagColumn: "skill_id", names: d.skills });
  }
  if (d.positions) {
    await tx.query("DELETE FROM startup_positions WHERE startup_id = ?", [startupId]);
    if (d.positions.length) {
      await tx.query("INSERT INTO startup_positions (startup_id, title) VALUES ?", [d.positions.map((t) => [startupId, t])]);
    }
  }
}

// POST /api/startups
router.post("/", requireAuth, async (req, res) => {
  const d = validate(req.body, startupSchema);
  const id = await transaction(async (tx) => {
    const r = await tx.query(
      `INSERT INTO startups (founder_id, name, tagline, description, problem, solution, industry, stage, logo_color, website)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, d.name, d.tagline, d.description, d.problem ?? null, d.solution ?? null, d.industry,
        d.stage ?? "Idea", d.logoColor ?? "#4F46E5", d.website ?? null]
    );
    await tx.query("INSERT INTO startup_members (startup_id, user_id, role, status) VALUES (?, ?, 'Founder', 'active')", [r.insertId, req.user.id]);
    await saveTags(tx, r.insertId, d);
    return r.insertId;
  });
  res.status(201).json({ id });
});

// PUT /api/startups/:id — partial update; null clears optional fields
router.put("/:id", requireAuth, async (req, res) => {
  const id = intParam(req.params.id);
  assertFounder(await getStartupOrThrow(id), req.user);
  const d = validate(req.body, startupSchema, { partial: true });

  const columns = {
    name: "name", tagline: "tagline", description: "description", problem: "problem", solution: "solution",
    industry: "industry", stage: "stage", logoColor: "logo_color", website: "website",
  };
  await transaction(async (tx) => {
    const sets = [];
    const params = [];
    for (const [key, col] of Object.entries(columns)) {
      if (key in d) { sets.push(`${col} = ?`); params.push(d[key]); }
    }
    if (sets.length) await tx.query(`UPDATE startups SET ${sets.join(", ")} WHERE id = ?`, [...params, id]);
    await saveTags(tx, id, d);
  });
  res.json({ id });
});

// DELETE /api/startups/:id
router.delete("/:id", requireAuth, async (req, res) => {
  const id = intParam(req.params.id);
  assertFounder(await getStartupOrThrow(id), req.user);
  await query("DELETE FROM startups WHERE id = ?", [id]);
  res.json({ ok: true });
});

export default router;
