import { Router } from "express";
import { query, one } from "../db.js";
import { requireAuth } from "../lib/auth.js";
import { intParam } from "../lib/http.js";
import { PERSON_COLUMNS, pickPerson, stripPerson } from "../lib/people.js";

const router = Router();

// GET /api/notifications?unread=true
router.get("/", requireAuth, async (req, res) => {
  const unreadOnly = req.query.unread === "true";
  const rows = await query(
    `SELECT n.id, n.type, n.message, n.link, n.is_read AS isRead, n.created_at AS createdAt, ${PERSON_COLUMNS("p", "actor")}
     FROM notifications n LEFT JOIN profiles p ON p.user_id = n.actor_id
     WHERE n.user_id = ? ${unreadOnly ? "AND n.is_read = FALSE" : ""}
     ORDER BY n.created_at DESC, n.id DESC LIMIT 100`,
    [req.user.id]
  );
  const { unread } = await one("SELECT COUNT(*) AS unread FROM notifications WHERE user_id = ? AND is_read = FALSE", [req.user.id]);
  res.json({
    unread: Number(unread),
    notifications: rows.map((r) => {
      const actor = pickPerson(r, "actor");
      return { ...stripPerson(r, "actor"), isRead: Boolean(r.isRead), actor };
    }),
  });
});

// GET /api/notifications/summary — unread counts for the top bar badges (polled)
router.get("/summary", requireAuth, async (req, res) => {
  const [n, m] = await Promise.all([
    one("SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND is_read = FALSE", [req.user.id]),
    one("SELECT COUNT(*) AS c FROM messages WHERE recipient_id = ? AND read_at IS NULL", [req.user.id]),
  ]);
  res.json({ notifications: Number(n.c), messages: Number(m.c) });
});

// PATCH /api/notifications/read-all
router.patch("/read-all", requireAuth, async (req, res) => {
  await query("UPDATE notifications SET is_read = TRUE WHERE user_id = ?", [req.user.id]);
  res.json({ ok: true });
});

// PATCH /api/notifications/:id/read
router.patch("/:id/read", requireAuth, async (req, res) => {
  await query("UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?", [intParam(req.params.id), req.user.id]);
  res.json({ ok: true });
});

// DELETE /api/notifications/:id
router.delete("/:id", requireAuth, async (req, res) => {
  await query("DELETE FROM notifications WHERE id = ? AND user_id = ?", [intParam(req.params.id), req.user.id]);
  res.json({ ok: true });
});

// DELETE /api/notifications — clear all
router.delete("/", requireAuth, async (req, res) => {
  await query("DELETE FROM notifications WHERE user_id = ?", [req.user.id]);
  res.json({ ok: true });
});

export default router;
