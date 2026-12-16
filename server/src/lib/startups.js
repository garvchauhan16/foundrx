import { PERSON_COLUMNS, pickPerson, stripPerson } from "./people.js";

export const STARTUP_SELECT = `
  s.id, s.name, s.tagline, s.description, s.problem, s.solution, s.industry, s.stage,
  s.logo_color AS logoColor, s.website, s.created_at AS createdAt,
  ${PERSON_COLUMNS("fp", "founder")},
  (SELECT GROUP_CONCAT(sk.name ORDER BY sk.name SEPARATOR '||')
     FROM startup_skills ss JOIN skills sk ON sk.id = ss.skill_id WHERE ss.startup_id = s.id) AS skills,
  (SELECT GROUP_CONCAT(sp.title ORDER BY sp.id SEPARATOR '||')
     FROM startup_positions sp WHERE sp.startup_id = s.id) AS positions,
  (SELECT COUNT(*) FROM startup_members sm WHERE sm.startup_id = s.id AND sm.status = 'active') AS teamSize`;

export function shape(row) {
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


/**
 * How well a startup fits a builder, 35 to 97, with reasons.
 *  - +14 per needed skill the builder has (up to +42)
 *  - +14 if the startup's industry is one of the builder's interests
 *  - +6 if it has open roles
 */
export function startupFit(me, startup) {
  if (!me) return null;
  const matchedSkills = startup.skills.filter((s) => me.skills.includes(s));
  const industryMatch = me.interests.includes(startup.industry);
  const score = 35 + Math.min(matchedSkills.length * 14, 42) + (industryMatch ? 14 : 0) + (startup.positions.length ? 6 : 0);
  const reasons = [];
  if (matchedSkills.length) reasons.push(`They need ${matchedSkills.slice(0, 3).join(", ")}, which you have`);
  if (industryMatch) reasons.push(`You're interested in ${startup.industry}`);
  if (startup.positions.length) reasons.push(`Hiring: ${startup.positions[0]}`);
  return { score: Math.min(score, 97), matchedSkills, reasons };
}
