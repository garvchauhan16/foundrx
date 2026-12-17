import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { one, query, transaction } from "../db.js";
import { config } from "../config.js";
import { requireAuth, optionalAuth, setSessionCookie, clearSessionCookie } from "../lib/auth.js";
import { validate, badRequest, conflict, HttpError, EMAIL_RE, URL_RE } from "../lib/http.js";
import { rateLimit } from "../lib/rateLimit.js";
import { getProfile } from "../lib/people.js";
import { checkEmail } from "../lib/emailCheck.js";
import { saveAvatar, removeAvatar } from "../lib/avatarStore.js";
import { AVAILABILITY, EXPERIENCE, syncTags } from "../lib/domain.js";

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
const checkLimiter = rateLimit({ windowMs: 60 * 1000, max: 30 });

const AVATAR_COLORS = ["#4F46E5", "#0EA5E9", "#10B981", "#F59E0B", "#EC4899", "#8B5CF6", "#14B8A6", "#EF4444"];
const colorFor = (s) => AVATAR_COLORS[[...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % AVATAR_COLORS.length];

async function me(userId) {
  // Three independent lookups: run them together instead of one round trip after another.
  const [profile, account, links] = await Promise.all([
    getProfile(userId),
    one("SELECT email, role, password_hash IS NOT NULL AS has_password FROM users WHERE id = ?", [userId]),
    query("SELECT provider FROM oauth_identities WHERE user_id = ?", [userId]),
  ]);
  return profile && {
    ...profile,
    email: account.email,
    role: account.role,
    hasPassword: Boolean(account.has_password),
    providers: links.map((l) => l.provider),
  };
}

// POST /api/auth/register
router.post("/register", authLimiter, async (req, res) => {
  const data = validate(req.body, {
    name: { type: "string", required: true, min: 2, max: 120 },
    email: { type: "string", required: true, max: 191, pattern: EMAIL_RE, message: "Enter a valid email address." },
    password: { type: "string", required: true, min: 8, max: 72 },
  });
  const check = await checkEmail(data.email);
  if (!check.ok) throw badRequest(check.reason);
  const email = check.email;

  if (await one("SELECT id FROM users WHERE email = ?", [email])) {
    throw conflict("An account with this email already exists.");
  }

  const hash = await bcrypt.hash(req.body.password, 10); // use the raw password, not the trimmed one
  const userId = await transaction(async (tx) => {
    const r = await tx.query("INSERT INTO users (email, password_hash) VALUES (?, ?)", [email, hash]);
    await tx.query("INSERT INTO profiles (user_id, full_name, avatar_color) VALUES (?, ?, ?)", [
      r.insertId,
      data.name,
      colorFor(email),
    ]);
    return r.insertId;
  });

  setSessionCookie(res, { id: userId, role: "member" });
  res.status(201).json({ user: await me(userId) });
});

// POST /api/auth/check-email { email } -> { ok, reason?, suggestion? }
// Lets the sign-up form flag a fake address before the user submits. Doesn't reveal whether an account exists.
router.post("/check-email", checkLimiter, async (req, res) => {
  const { ok, reason, suggestion } = await checkEmail(req.body?.email);
  res.json({ ok, reason, suggestion });
});

// POST /api/auth/login
router.post("/login", authLimiter, async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    throw badRequest("Email and password are required.");
  }
  const user = await one("SELECT id, role, password_hash FROM users WHERE email = ?", [email.trim().toLowerCase()]);
  if (user && !user.password_hash) {
    // Created with Google/GitHub and never set a password.
    const links = await query("SELECT provider FROM oauth_identities WHERE user_id = ?", [user.id]);
    const names = links.map((l) => (l.provider === "github" ? "GitHub" : "Google")).join(" or ") || "a social account";
    throw new HttpError(401, `This account uses ${names} to sign in. Use the "Continue with" button instead.`);
  }
  // Same message whether the email or the password is wrong.
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, "Incorrect email or password.");
  }
  setSessionCookie(res, user);
  res.json({ user: await me(user.id) });
});

// POST /api/auth/demo-login (only when ENABLE_DEMO_LOGIN=true)
router.post("/demo-login", authLimiter, async (_req, res) => {
  if (!config.enableDemoLogin) throw new HttpError(404, "Demo login is disabled.");
  const user = await one("SELECT id, role FROM users WHERE email = 'demo@foundrx.com'");
  if (!user) throw new HttpError(404, "Demo account not found. Run the seed script first.");
  setSessionCookie(res, user);
  res.json({ user: await me(user.id) });
});

// POST /api/auth/logout
router.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

// GET /api/auth/me — { user } when signed in, { user: null } for guests (no 401 noise on public pages)
router.get("/me", optionalAuth, async (req, res) => {
  if (!req.user) return res.json({ user: null });
  const user = await me(req.user.id);
  if (!user) {
    clearSessionCookie(res);
    throw new HttpError(401, "Your account no longer exists.");
  }
  res.json({ user });
});

// PUT /api/auth/profile — partial update; send only the fields that change
router.put("/profile", requireAuth, async (req, res) => {
  const d = validate(
    req.body,
    {
      name: { type: "string", required: true, min: 2, max: 120 },
      headline: { type: "string", required: true, max: 120 },
      college: { type: "string", max: 150 },
      location: { type: "string", max: 120 },
      graduationYear: { type: "int", min: 1990, max: 2040 },
      experience: { type: "string", enum: EXPERIENCE },
      availability: { type: "string", enum: AVAILABILITY },
      bio: { type: "string", max: 1000 },
      linkedinUrl: { type: "string", max: 255, pattern: URL_RE, message: "Must start with http:// or https://" },
      githubUrl: { type: "string", max: 255, pattern: URL_RE, message: "Must start with http:// or https://" },
      onboardingCompleted: { type: "bool" },
      skills: { type: "array", max: 15, itemMax: 80 },
      interests: { type: "array", max: 10, itemMax: 80 },
      goals: { type: "array", max: 6, itemMax: 150 },
    },
    { partial: true }
  );

  const columns = {
    name: "full_name", headline: "headline", college: "college", location: "location",
    graduationYear: "graduation_year", experience: "experience", availability: "availability",
    bio: "bio", linkedinUrl: "linkedin_url", githubUrl: "github_url", onboardingCompleted: "onboarding_completed",
  };
  // NOT NULL text columns get "" instead of null when cleared.
  const notNullText = new Set(["college", "location"]);

  await transaction(async (tx) => {
    const sets = [];
    const params = [];
    for (const [key, col] of Object.entries(columns)) {
      if (key in d) {
        sets.push(`${col} = ?`);
        params.push(d[key] === null && notNullText.has(key) ? "" : d[key]);
      }
    }
    if (sets.length) await tx.query(`UPDATE profiles SET ${sets.join(", ")} WHERE user_id = ?`, [...params, req.user.id]);

    if (d.skills) {
      await syncTags(tx, { table: "user_skills", catalog: "skills", ownerColumn: "user_id", ownerId: req.user.id, tagColumn: "skill_id", names: d.skills });
    }
    if (d.interests) {
      await syncTags(tx, { table: "user_interests", catalog: "interests", ownerColumn: "user_id", ownerId: req.user.id, tagColumn: "interest_id", names: d.interests });
    }
    if (d.goals) {
      await tx.query("DELETE FROM user_goals WHERE user_id = ?", [req.user.id]);
      if (d.goals.length) await tx.query("INSERT INTO user_goals (user_id, goal) VALUES ?", [d.goals.map((g) => [req.user.id, g])]);
    }
  });

  res.json({ user: await me(req.user.id) });
});

// PUT /api/auth/password
router.put("/password", requireAuth, authLimiter, async (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {};
  if (typeof newPassword !== "string" || newPassword.length < 8 || newPassword.length > 72) {
    throw badRequest("New password must be 8 to 72 characters.");
  }
  const user = await one("SELECT password_hash FROM users WHERE id = ?", [req.user.id]);
  // Social-only accounts have no password yet, so they can set a first one without a current password.
  if (user.password_hash && (typeof currentPassword !== "string" || !(await bcrypt.compare(currentPassword, user.password_hash)))) {
    throw badRequest("Your current password is incorrect.");
  }
  await query("UPDATE users SET password_hash = ? WHERE id = ?", [await bcrypt.hash(newPassword, 10), req.user.id]);
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Avatar upload. The client resizes the image and sends it as a data URL.
// ---------------------------------------------------------------------------
const MIME_EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_AVATAR_BYTES = 1024 * 1024;

// POST /api/auth/avatar  { image: "data:image/png;base64,..." }
router.post("/avatar", requireAuth, async (req, res) => {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(req.body?.image ?? "");
  if (!match) throw badRequest("Upload a JPG, PNG or WebP image.");
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length > MAX_AVATAR_BYTES) throw badRequest("Image must be under 1 MB.");

  // Check the file's magic bytes, not just the declared type.
  const sig = buffer.subarray(0, 12);
  const ok =
    (match[1] === "image/jpeg" && sig[0] === 0xff && sig[1] === 0xd8) ||
    (match[1] === "image/png" && sig.toString("hex", 0, 4) === "89504e47") ||
    (match[1] === "image/webp" && sig.toString("ascii", 0, 4) === "RIFF" && sig.toString("ascii", 8, 12) === "WEBP");
  if (!ok) throw badRequest("That file is not a valid image.");

  const file = `${req.user.id}-${crypto.randomBytes(6).toString("hex")}.${MIME_EXT[match[1]]}`;
  const url = await saveAvatar(file, buffer, match[1]);

  const old = await one("SELECT avatar_url FROM profiles WHERE user_id = ?", [req.user.id]);
  await query("UPDATE profiles SET avatar_url = ? WHERE user_id = ?", [url, req.user.id]);
  await removeAvatar(old?.avatar_url);

  res.json({ user: await me(req.user.id) });
});

// DELETE /api/auth/avatar
router.delete("/avatar", requireAuth, async (req, res) => {
  const old = await one("SELECT avatar_url FROM profiles WHERE user_id = ?", [req.user.id]);
  await query("UPDATE profiles SET avatar_url = NULL WHERE user_id = ?", [req.user.id]);
  await removeAvatar(old?.avatar_url);
  res.json({ user: await me(req.user.id) });
});

// DELETE /api/auth/account  { password }  (social-only accounts have no password: they send { confirm: "DELETE" })
router.delete("/account", requireAuth, async (req, res) => {
  const user = await one("SELECT password_hash FROM users WHERE id = ?", [req.user.id]);
  if (user.password_hash) {
    if (typeof req.body?.password !== "string" || !(await bcrypt.compare(req.body.password, user.password_hash))) {
      throw badRequest("Password is incorrect.");
    }
  } else if (req.body?.confirm !== "DELETE") {
    throw badRequest('Type DELETE to confirm.');
  }
  const old = await one("SELECT avatar_url FROM profiles WHERE user_id = ?", [req.user.id]);
  await query("DELETE FROM users WHERE id = ?", [req.user.id]); // cascades to everything they own
  await removeAvatar(old?.avatar_url);
  clearSessionCookie(res);
  res.json({ ok: true });
});

export default router;
