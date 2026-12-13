import { Router } from "express";
import { query, one, transaction, direct } from "../db.js";
import { requireAuth } from "../lib/auth.js";
import { validate, intParam, notFound, forbidden, conflict, badRequest } from "../lib/http.js";
import { PERSON_COLUMNS, pickPerson, stripPerson } from "../lib/people.js";
import { AVAILABILITY, getStartupOrThrow, displayName, notify } from "../lib/domain.js";

const router = Router();

// GET /api/applications?type=sent|received
router.get("/", requireAuth, async (req, res) => {
  const type = req.query.type === "received" ? "received" : "sent";
  const rows =
    type === "sent"
      ? await query(
          `SELECT a.id, a.position, a.message, a.availability, a.status, a.created_at AS createdAt, a.updated_at AS updatedAt,
                  s.id AS startupId, s.name AS startupName, s.tagline AS startupTagline, s.logo_color AS startupColor
           FROM applications a JOIN startups s ON s.id = a.startup_id
           WHERE a.applicant_id = ? ORDER BY a.created_at DESC`,
          [req.user.id]
        )
      : await query(
          `SELECT a.id, a.position, a.message, a.availability, a.status, a.created_at AS createdAt, a.updated_at AS updatedAt,
                  s.id AS startupId, s.name AS startupName, s.tagline AS startupTagline, s.logo_color AS startupColor,
                  ${PERSON_COLUMNS("p", "applicant")}
           FROM applications a
           JOIN startups s ON s.id = a.startup_id
           JOIN profiles p ON p.user_id = a.applicant_id
           WHERE s.founder_id = ? AND a.status <> 'withdrawn'
           ORDER BY a.status = 'pending' DESC, a.created_at DESC`,
          [req.user.id]
        );

  const applications = rows.map((r) => {
    const out = {
      ...r,
      startup: { id: r.startupId, name: r.startupName, tagline: r.startupTagline, logoColor: r.startupColor },
      applicant: type === "received" ? pickPerson(r, "applicant") : undefined,
    };
    for (const k of ["startupId", "startupName", "startupTagline", "startupColor"]) delete out[k];
    return stripPerson(out, "applicant");
  });
  res.json({ applications });
});

// POST /api/applications  { startupId, position, message, availability }
router.post("/", requireAuth, async (req, res) => {
  const d = validate(req.body, {
    startupId: { type: "int", required: true, min: 1 },
    position: { type: "string", max: 120 },
    message: { type: "string", required: true, min: 20, max: 2000 },
    availability: { type: "string", required: true, enum: AVAILABILITY },
  });
  const startup = await getStartupOrThrow(d.startupId);
  if (startup.founder_id === req.user.id) throw badRequest("You can't apply to your own startup.");

  const member = await one(
    "SELECT status FROM startup_members WHERE startup_id = ? AND user_id = ?",
    [startup.id, req.user.id]
  );
  if (member?.status === "active") throw conflict("You are already on this team.");

  const existing = await one("SELECT id, status FROM applications WHERE startup_id = ? AND applicant_id = ?", [startup.id, req.user.id]);
  if (existing && existing.status !== "withdrawn") throw conflict("You have already applied to this startup.");

  await transaction(async (tx) => {
    if (existing) {
      // Re-applying after a withdrawal reuses the row.
      await tx.query(
        "UPDATE applications SET position = ?, message = ?, availability = ?, status = 'pending', created_at = NOW() WHERE id = ?",
        [d.position ?? "", d.message, d.availability, existing.id]
      );
    } else {
      await tx.query(
        "INSERT INTO applications (startup_id, applicant_id, position, message, availability) VALUES (?, ?, ?, ?, ?)",
        [startup.id, req.user.id, d.position ?? "", d.message, d.availability]
      );
    }
    await notify(tx, {
      userId: startup.founder_id,
      actorId: req.user.id,
      type: "application_received",
      message: `${await displayName(req.user.id)} applied to ${startup.name}${d.position ? ` as ${d.position}` : ""}.`,
      link: "/applications?tab=received",
    });
  });
  res.status(201).json({ ok: true });
});

async function loadApplication(id) {
  const app = await one(
    `SELECT a.id, a.status, a.position, a.applicant_id, s.id AS startup_id, s.founder_id, s.name AS startup_name
     FROM applications a JOIN startups s ON s.id = a.startup_id WHERE a.id = ?`,
    [id]
  );
  if (!app) throw notFound("Application not found.");
  return app;
}

// PATCH /api/applications/:id  { status: accepted | rejected }  (founder only)
router.patch("/:id", requireAuth, async (req, res) => {
  const id = intParam(req.params.id);
  const { status } = validate(req.body, { status: { type: "string", required: true, enum: ["accepted", "rejected"] } });
  const app = await loadApplication(id);
  if (app.founder_id !== req.user.id && req.user.role !== "admin") throw forbidden("Only the founder can review applications.");
  if (app.status !== "pending") throw conflict(`This application was already ${app.status}.`);

  await transaction(async (tx) => {
    await tx.query("UPDATE applications SET status = ? WHERE id = ?", [status, id]);
    if (status === "accepted") {
      // Accepted applicants join the startup's team (bug F2 in the original).
      await tx.query(
        `INSERT INTO startup_members (startup_id, user_id, role, status, invited_by) VALUES (?, ?, ?, 'active', ?)
         ON DUPLICATE KEY UPDATE status = 'active', role = VALUES(role)`,
        [app.startup_id, app.applicant_id, app.position || "Team Member", req.user.id]
      );
    }
    await notify(tx, {
      userId: app.applicant_id,
      actorId: req.user.id,
      type: "application_update",
      message: status === "accepted"
        ? `Your application to ${app.startup_name} was accepted. Welcome to the team!`
        : `Your application to ${app.startup_name} was not accepted this time.`,
      link: status === "accepted" ? "/team" : "/applications",
    });
  });
  res.json({ ok: true, status });
});

// DELETE /api/applications/:id — applicant withdraws a pending application (missing in the original, bug F1)
router.delete("/:id", requireAuth, async (req, res) => {
  const id = intParam(req.params.id);
  const app = await loadApplication(id);
  if (app.applicant_id !== req.user.id) throw forbidden("You can only withdraw your own applications.");
  if (app.status !== "pending") throw conflict("Only pending applications can be withdrawn.");
  await direct.query("UPDATE applications SET status = 'withdrawn' WHERE id = ?", [id]);
  res.json({ ok: true });
});

export default router;
