import { Router } from "express";
import { query, one } from "../db.js";
import { requireAuth } from "../lib/auth.js";
import { validate, intParam, notFound, forbidden } from "../lib/http.js";
import { rateLimit } from "../lib/rateLimit.js";
import { PERSON_COLUMNS, pickPerson } from "../lib/people.js";
import { areConnected } from "../lib/domain.js";

const router = Router();
const sendLimiter = rateLimit({ windowMs: 60 * 1000, max: 30, message: "You're sending messages too quickly." });

// GET /api/messages/threads -> { threads: [...conversations], contacts: [...connections with no messages yet] }
router.get("/threads", requireAuth, async (req, res) => {
  const me = req.user.id;
  const threads = await query(
    `SELECT t.otherId, t.unread, m.id AS lastId, m.body AS lastBody, m.sender_id AS lastSenderId, m.created_at AS lastAt,
            ${PERSON_COLUMNS("p", "other")}
     FROM (
       SELECT IF(sender_id = ?, recipient_id, sender_id) AS otherId,
              MAX(id) AS lastId,
              SUM(recipient_id = ? AND read_at IS NULL) AS unread
       FROM messages WHERE sender_id = ? OR recipient_id = ?
       GROUP BY otherId
     ) t
     JOIN messages m ON m.id = t.lastId
     JOIN profiles p ON p.user_id = t.otherId
     ORDER BY m.created_at DESC, m.id DESC`,
    [me, me, me, me]
  );

  const contacts = await query(
    `SELECT ${PERSON_COLUMNS("p", "other")}
     FROM connections c JOIN profiles p ON p.user_id = IF(c.user_low = ?, c.user_high, c.user_low)
     WHERE (c.user_low = ? OR c.user_high = ?) AND c.status = 'accepted'
     ORDER BY p.full_name`,
    [me, me, me]
  );

  const inThreads = new Set(threads.map((t) => t.otherId));
  res.json({
    threads: threads.map((t) => ({
      user: pickPerson(t, "other"),
      unread: Number(t.unread),
      lastMessage: { id: t.lastId, body: t.lastBody, fromMe: t.lastSenderId === me, createdAt: t.lastAt },
    })),
    contacts: contacts.map((c) => pickPerson(c, "other")).filter((c) => !inThreads.has(c.id)),
  });
});

// GET /api/messages/:userId?after=<messageId> — conversation (latest 200, or only newer than `after` when polling)
router.get("/:userId", requireAuth, async (req, res) => {
  const me = req.user.id;
  const otherId = intParam(req.params.userId, "user id");
  const other = await one(`SELECT ${PERSON_COLUMNS("p", "other")} FROM profiles p WHERE p.user_id = ?`, [otherId]);
  if (!other) throw notFound("Builder not found.");

  const after = Number.parseInt(req.query.after, 10) || 0;
  const rows = await query(
    `SELECT * FROM (
       SELECT id, sender_id AS senderId, body, read_at AS readAt, created_at AS createdAt
       FROM messages
       WHERE ((sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?)) AND id > ?
       ORDER BY id DESC LIMIT 200
     ) recent ORDER BY id`,
    [me, otherId, otherId, me, after]
  );
  await query("UPDATE messages SET read_at = NOW() WHERE sender_id = ? AND recipient_id = ? AND read_at IS NULL", [otherId, me]);

  res.json({
    user: pickPerson(other, "other"),
    canMessage: await areConnected(me, otherId),
    messages: rows.map((m) => ({ id: m.id, body: m.body, fromMe: m.senderId === me, readAt: m.readAt, createdAt: m.createdAt })),
  });
});

// POST /api/messages/:userId  { body } — only between accepted connections
router.post("/:userId", requireAuth, sendLimiter, async (req, res) => {
  const otherId = intParam(req.params.userId, "user id");
  const { body } = validate(req.body, { body: { type: "string", required: true, max: 2000 } });
  if (!(await areConnected(req.user.id, otherId))) throw forbidden("You can only message builders you're connected with.");
  const r = await query("INSERT INTO messages (sender_id, recipient_id, body) VALUES (?, ?, ?)", [req.user.id, otherId, body]);
  const msg = await one("SELECT id, body, read_at AS readAt, created_at AS createdAt FROM messages WHERE id = ?", [r.insertId]);
  res.status(201).json({ message: { ...msg, fromMe: true } });
});

export default router;
