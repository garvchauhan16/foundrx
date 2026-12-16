import { Router } from "express";
import { query, one, transaction } from "../db.js";
import { requireAuth } from "../lib/auth.js";
import { validate, intParam, notFound, forbidden, conflict, badRequest } from "../lib/http.js";
import { PERSON_COLUMNS, pickPerson } from "../lib/people.js";
import { pair, displayName, notify } from "../lib/domain.js";

const router = Router();

// GET /api/connections -> { accepted, incoming, outgoing }
router.get("/", requireAuth, async (req, res) => {
  const me = req.user.id;
  const rows = await query(
    `SELECT c.id, c.status, c.note, c.requested_by AS requestedBy, c.created_at AS createdAt, c.updated_at AS updatedAt,
            ${PERSON_COLUMNS("p", "other")}
     FROM connections c
     JOIN profiles p ON p.user_id = IF(c.user_low = ?, c.user_high, c.user_low)
     WHERE c.user_low = ? OR c.user_high = ?
     ORDER BY c.updated_at DESC`,
    [me, me, me]
  );

  const result = { accepted: [], incoming: [], outgoing: [] };
  for (const r of rows) {
    const item = { id: r.id, status: r.status, note: r.note, createdAt: r.createdAt, updatedAt: r.updatedAt, user: pickPerson(r, "other") };
    if (r.status === "accepted") result.accepted.push(item);
    else if (r.requestedBy === me) result.outgoing.push(item);
    else result.incoming.push(item);
  }
  res.json(result);
});

// POST /api/connections  { userId, note? }
router.post("/", requireAuth, async (req, res) => {
  const { userId, note } = validate(req.body, {
    userId: { type: "int", required: true, min: 1 },
    note: { type: "string", max: 280 },
  });
  if (userId === req.user.id) throw badRequest("You can't connect with yourself.");
  if (!(await one("SELECT id FROM users WHERE id = ?", [userId]))) throw notFound("Builder not found.");

  const [low, high] = pair(req.user.id, userId);
  const existing = await one("SELECT id, status, requested_by FROM connections WHERE user_low = ? AND user_high = ?", [low, high]);
  if (existing) {
    if (existing.status === "accepted") throw conflict("You are already connected.");
    if (existing.requested_by === req.user.id) throw conflict("Request already sent.");
    throw conflict("This builder already sent you a request. Accept it from your connections page.");
  }

  const id = await transaction(async (tx) => {
    const r = await tx.query(
      "INSERT INTO connections (user_low, user_high, requested_by, note) VALUES (?, ?, ?, ?)",
      [low, high, req.user.id, note ?? null]
    );
    await notify(tx, {
      userId,
      actorId: req.user.id,
      type: "connection_request",
      message: `${await displayName(req.user.id)} sent you a connection request.`,
      link: "/connections?tab=incoming",
    });
    return r.insertId;
  });
  res.status(201).json({ id, status: "pending", direction: "outgoing" });
});

async function loadForUser(id, userId) {
  const c = await one("SELECT id, user_low, user_high, requested_by, status FROM connections WHERE id = ?", [id]);
  if (!c || (c.user_low !== userId && c.user_high !== userId)) throw notFound("Connection not found.");
  return c;
}

// PATCH /api/connections/:id/accept — only the receiver can accept
router.patch("/:id/accept", requireAuth, async (req, res) => {
  const c = await loadForUser(intParam(req.params.id), req.user.id);
  if (c.status !== "pending") throw conflict("Already connected.");
  if (c.requested_by === req.user.id) throw forbidden("Waiting for the other builder to accept.");

  await transaction(async (tx) => {
    await tx.query("UPDATE connections SET status = 'accepted' WHERE id = ?", [c.id]);
    await notify(tx, {
      userId: c.requested_by,
      actorId: req.user.id,
      type: "connection_accepted",
      message: `${await displayName(req.user.id)} accepted your connection request.`,
      link: `/builders/${req.user.id}`,
    });
  });
  res.json({ ok: true });
});

// DELETE /api/connections/:id — decline, cancel, or remove (either side)
router.delete("/:id", requireAuth, async (req, res) => {
  const c = await loadForUser(intParam(req.params.id), req.user.id);
  await query("DELETE FROM connections WHERE id = ?", [c.id]);
  res.json({ ok: true });
});

export default router;
