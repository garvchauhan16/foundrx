import { query } from "../db.js";

const list = (s) => (s ? s.split("||") : []);

/** SELECT list that returns a full public profile, with skills/interests/goals aggregated (no N+1). */
export const PROFILE_SELECT = `
  u.id, u.created_at AS joinedAt,
  p.full_name AS name, p.headline, p.college, p.location, p.graduation_year AS graduationYear,
  p.experience, p.availability, p.bio, p.avatar_url AS avatarUrl, p.avatar_color AS avatarColor,
  p.linkedin_url AS linkedinUrl, p.github_url AS githubUrl, p.onboarding_completed AS onboardingCompleted,
  (SELECT GROUP_CONCAT(s.name ORDER BY s.name SEPARATOR '||')
     FROM user_skills us JOIN skills s ON s.id = us.skill_id WHERE us.user_id = u.id) AS skills,
  (SELECT GROUP_CONCAT(i.name ORDER BY i.name SEPARATOR '||')
     FROM user_interests ui JOIN interests i ON i.id = ui.interest_id WHERE ui.user_id = u.id) AS interests,
  (SELECT GROUP_CONCAT(g.goal ORDER BY g.id SEPARATOR '||')
     FROM user_goals g WHERE g.user_id = u.id) AS goals`;

export function shapeProfile(row) {
  if (!row) return null;
  return {
    ...row,
    onboardingCompleted: Boolean(row.onboardingCompleted),
    skills: list(row.skills),
    interests: list(row.interests),
    goals: list(row.goals),
  };
}

export async function getProfile(userId) {
  const rows = await query(
    `SELECT ${PROFILE_SELECT} FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.id = ?`,
    [userId]
  );
  return shapeProfile(rows[0]);
}

/** Small "person chip" used inside other objects (author, applicant, member...). */
export const PERSON_COLUMNS = (alias, prefix) => `
  ${alias}.user_id AS ${prefix}Id, ${alias}.full_name AS ${prefix}Name, ${alias}.headline AS ${prefix}Headline,
  ${alias}.avatar_url AS ${prefix}AvatarUrl, ${alias}.avatar_color AS ${prefix}AvatarColor`;

export function pickPerson(row, prefix) {
  if (row[`${prefix}Id`] == null) return null;
  return {
    id: row[`${prefix}Id`],
    name: row[`${prefix}Name`],
    headline: row[`${prefix}Headline`],
    avatarUrl: row[`${prefix}AvatarUrl`],
    avatarColor: row[`${prefix}AvatarColor`],
  };
}

export function stripPerson(row, prefix) {
  for (const k of ["Id", "Name", "Headline", "AvatarUrl", "AvatarColor"]) delete row[`${prefix}${k}`];
  return row;
}

// ---------------------------------------------------------------------------
// Compatibility score (server-side only, so every page shows the same number)
// ---------------------------------------------------------------------------
let categoryCache = null;
export async function skillCategories() {
  if (!categoryCache) {
    const rows = await query("SELECT name, category FROM skills");
    categoryCache = new Map(rows.map((r) => [r.name, r.category]));
    setTimeout(() => (categoryCache = null), 60_000).unref();
  }
  return categoryCache;
}

/**
 * Score from 35 to 98 with human-readable reasons.
 *  - base: 35
 *  - shared interests: +12 each, up to +24
 *  - skill areas the other person brings that you lack: +15 each, up to +30
 *  - some common skill ground (a shared area): +6
 *  - availability: +10 if equal, +5 if either is Flexible
 */
export function compatibility(me, other, categories) {
  if (!me || !other) return null;
  const areas = (skills) => new Set(skills.map((s) => categories.get(s)).filter(Boolean));
  const myAreas = areas(me.skills);
  const theirAreas = areas(other.skills);

  const sharedInterests = other.interests.filter((i) => me.interests.includes(i));
  const complementaryAreas = [...theirAreas].filter((a) => !myAreas.has(a));
  const commonAreas = [...theirAreas].filter((a) => myAreas.has(a));

  let score = 35;
  const reasons = [];

  score += Math.min(sharedInterests.length * 12, 24);
  if (sharedInterests.length) reasons.push(`You both care about ${sharedInterests.slice(0, 3).join(", ")}`);

  score += Math.min(complementaryAreas.length * 15, 30);
  if (complementaryAreas.length) reasons.push(`Brings ${complementaryAreas.join(" & ").toLowerCase()} skills you don't have`);

  if (commonAreas.length) {
    score += 6;
    reasons.push(`Shared ground in ${commonAreas[0].toLowerCase()}`);
  }

  if (me.availability && me.availability === other.availability) {
    score += 10;
    reasons.push(`Same availability (${other.availability.toLowerCase()})`);
  } else if (me.availability === "Flexible" || other.availability === "Flexible") {
    score += 5;
    reasons.push("Flexible schedules");
  }

  return { score: Math.min(score, 98), sharedInterests, complementaryAreas, reasons };
}
