import { Router } from "express";
import { query, one, transaction } from "../db.js";
import { requireAuth } from "../lib/auth.js";
import { validate, intParam, notFound, forbidden, conflict, badRequest } from "../lib/http.js";
import { PERSON_COLUMNS, pickPerson } from "../lib/people.js";
import { getStartupOrThrow, assertFounder, areConnected, displayName, notify } from "../lib/domain.js";

const router = Router();

// GET /api/teams -> { teams: [...startups I'm on, with members], invitations: [...invites waiting for me] }
router.get("/", requireAuth, async (req, res) => {
  const me = req.user.id;
  const startups = await query(
    `SELECT s.id, s.name, s.tagline, s.stage, s.industry, s.logo_color AS logoColor, s.founder_id AS founderId, sm.role AS myRole
     FROM startup_members sm JOIN startups s ON s.id = sm.startup_id
     WHERE sm.user_id = ? AND sm.status = 'active'
     ORDER BY s.founder_id = ? DESC, s.created_at DESC`,
    [me, me]
  );

  const ids = startups.map((s) => s.id);
  const members = ids.length
    ? await query(
        `SELECT sm.startup_id AS startupId, sm.role, sm.status, sm.created_at AS since, ${PERSON_COLUMNS("p", "member")}
         FROM startup_members sm JOIN profiles p ON p.user_id = sm.user_id
         WHERE sm.startup_id IN (?)
         ORDER BY sm.role = 'Founder' DESC, sm.created_at`,
        [ids]
      )
    : [];

  const teams = startups.map((s) => {
    const isFounder = s.founderId === me;
    const all = members.filter((m) => m.startupId === s.id);
    const toMember = (m) => ({ ...pickPerson(m, "member"), role: m.role, status: m.status, since: m.since });
    return {
      startup: { id: s.id, name: s.name, tagline: s.tagline, stage: s.stage, industry: s.industry, logoColor: s.logoColor },
      myRole: s.myRole,
      isFounder,
      members: all.filter((m) => m.status === "active").map(toMember),
      pendingInvites: isFounder ? all.filter((m) => m.status === "invited").map(toMember) : [],
    };
  });

  const invitations = await query(
    `SELECT s.id AS startupId, s.name AS startupName, s.tagline, s.logo_color AS logoColor, sm.role, sm.created_at AS createdAt,
            ${PERSON_COLUMNS("p", "inviter")}
     FROM startup_members sm
     JOIN startups s ON s.id = sm.startup_id
     LEFT JOIN profiles p ON p.user_id = sm.invited_by
     WHERE sm.user_id = ? AND sm.status = 'invited'
     ORDER BY sm.created_at DESC`,
    [me]
  );

  res.json({
    teams,
    invitations: invitations.map((i) => ({
      startup: { id: i.startupId, name: i.startupName, tagline: i.tagline, logoColor: i.logoColor },
      role: i.role,
      createdAt: i.createdAt,
      invitedBy: pickPerson(i, "inviter"),
    })),
  });
});

// POST /api/teams/:startupId/invites  { userId, role } — founder invites an accepted connection
router.post("/:startupId/invites", requireAuth, async (req, res) => {
  const startup = await getStartupOrThrow(intParam(req.params.startupId, "startup id"));
  assertFounder(startup, req.user);
  const d = validate(req.body, {
    userId: { type: "int", required: true, min: 1 },
    role: { type: "string", required: true, min: 2, max: 100 },
  });
  if (d.userId === req.user.id) throw badRequest("You are already on this team.");
  if (!(await areConnected(req.user.id, d.userId))) throw forbidden("You can only invite builders you are connected with.");

  const existing = await one("SELECT status FROM startup_members WHERE startup_id = ? AND user_id = ?", [startup.id, d.userId]);
  if (existing?.status === "active") throw conflict("This builder is already on the team.");
  if (existing?.status === "invited") throw conflict("An invite is already pending.");

  await transaction(async (tx) => {
    await tx.query(
      "INSERT INTO startup_members (startup_id, user_id, role, status, invited_by) VALUES (?, ?, ?, 'invited', ?)",
      [startup.id, d.userId, d.role, req.user.id]
    );
    await notify(tx, {
      userId: d.userId,
      actorId: req.user.id,
      type: "team_invite",
      message: `${await displayName(req.user.id)} invited you to join ${startup.name} as ${d.role}.`,
      link: "/team",
    });
  });
  res.status(201).json({ ok: true });
});

// POST /api/teams/:startupId/accept — the invited user accepts their own invite
router.post("/:startupId/accept", requireAuth, async (req, res) => {
  const startup = await getStartupOrThrow(intParam(req.params.startupId, "startup id"));
  const invite = await one(
    "SELECT role FROM startup_members WHERE startup_id = ? AND user_id = ? AND status = 'invited'",
    [startup.id, req.user.id]
  );
  if (!invite) throw notFound("No pending invite for this startup.");

  await transaction(async (tx) => {
    await tx.query("UPDATE startup_members SET status = 'active' WHERE startup_id = ? AND user_id = ?", [startup.id, req.user.id]);
    await notify(tx, {
      userId: startup.founder_id,
      actorId: req.user.id,
      type: "team_joined",
      message: `${await displayName(req.user.id)} joined ${startup.name} as ${invite.role}.`,
      link: "/team",
    });
  });
  res.json({ ok: true });
});

// PATCH /api/teams/:startupId/members/:userId  { role } — founder changes a member's role
router.patch("/:startupId/members/:userId", requireAuth, async (req, res) => {
  const startup = await getStartupOrThrow(intParam(req.params.startupId, "startup id"));
  assertFounder(startup, req.user);
  const userId = intParam(req.params.userId, "user id");
  const { role } = validate(req.body, { role: { type: "string", required: true, min: 2, max: 100 } });
  const r = await query("UPDATE startup_members SET role = ? WHERE startup_id = ? AND user_id = ?", [role, startup.id, userId]);
  if (!r.affectedRows) throw notFound("Member not found.");
  res.json({ ok: true });
});

// DELETE /api/teams/:startupId/members/:userId
// Founder: remove a member or cancel an invite. Anyone: leave a team or decline their own invite.
router.delete("/:startupId/members/:userId", requireAuth, async (req, res) => {
  const startup = await getStartupOrThrow(intParam(req.params.startupId, "startup id"));
  const userId = intParam(req.params.userId, "user id");
  const isFounder = startup.founder_id === req.user.id || req.user.role === "admin";

  if (userId === startup.founder_id) throw badRequest("The founder can't be removed. Delete the startup instead.");
  if (userId !== req.user.id && !isFounder) throw forbidden("Only the founder can remove other members.");

  const r = await query("DELETE FROM startup_members WHERE startup_id = ? AND user_id = ?", [startup.id, userId]);
  if (!r.affectedRows) throw notFound("Member not found.");
  res.json({ ok: true });
});

export default router;
