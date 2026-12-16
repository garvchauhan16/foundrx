import { Router } from "express";
import { query } from "../db.js";
import { requireAuth } from "../lib/auth.js";
import { PROFILE_SELECT, shapeProfile, getProfile, skillCategories, compatibility } from "../lib/people.js";
import { STARTUP_SELECT, shape as shapeStartup, startupFit } from "../lib/startups.js";

const router = Router();

// GET /api/insights -> startups that fit me, and skill gaps on my teams with builders who could fill them
router.get("/", requireAuth, async (req, res) => {
  const meId = req.user.id;
  const [me, categories, startupRows, memberRows] = await Promise.all([
    getProfile(meId),
    skillCategories(),
    query(`SELECT ${STARTUP_SELECT} FROM startups s JOIN profiles fp ON fp.user_id = s.founder_id`),
    query("SELECT startup_id, user_id FROM startup_members WHERE status = 'active'"),
  ]);

  const startups = startupRows.map(shapeStartup);
  const membersOf = new Map();
  for (const m of memberRows) (membersOf.get(m.startup_id) ?? membersOf.set(m.startup_id, []).get(m.startup_id)).push(m.user_id);
  const isMine = (s) => (membersOf.get(s.id) ?? []).includes(meId);

  const recommendedStartups = startups
    .filter((s) => !isMine(s))
    .map((s) => ({ ...s, fit: startupFit(me, s) }))
    .sort((a, b) => b.fit.score - a.fit.score || b.createdAt - a.createdAt)
    .slice(0, 6);

  // Skill gaps on the teams I belong to
  const myStartups = startups.filter(isMine).slice(0, 4);
  let teams = [];
  if (myStartups.length) {
    const everyone = (await query(
      `SELECT ${PROFILE_SELECT} FROM users u JOIN profiles p ON p.user_id = u.id WHERE p.onboarding_completed = TRUE`
    )).map(shapeProfile);
    const byId = new Map(everyone.map((p) => [p.id, p]));

    teams = myStartups.map((s) => {
      const memberIds = membersOf.get(s.id) ?? [];
      const teamSkills = new Set(memberIds.flatMap((id) => byId.get(id)?.skills ?? []));
      const covered = s.skills.filter((k) => teamSkills.has(k));
      const gaps = s.skills.filter((k) => !teamSkills.has(k));
      const candidates = everyone
        .filter((p) => !memberIds.includes(p.id))
        .map((p) => ({ p, fills: gaps.filter((g) => p.skills.includes(g)) }))
        .filter((c) => c.fills.length)
        .map(({ p, fills }) => ({ ...p, fills, match: p.id === meId ? null : compatibility(me, p, categories) }))
        .sort((a, b) => b.fills.length - a.fills.length || (b.match?.score ?? 0) - (a.match?.score ?? 0))
        .slice(0, 3);
      return { id: s.id, name: s.name, logoColor: s.logoColor, stage: s.stage, required: s.skills, covered, gaps, candidates };
    });
  }

  res.json({ recommendedStartups, teams });
});

export default router;
