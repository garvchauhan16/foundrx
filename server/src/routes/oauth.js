import { Router } from "express";
import crypto from "node:crypto";
import { one, query, transaction } from "../db.js";
import { config } from "../config.js";
import { setSessionCookie } from "../lib/auth.js";
import { rateLimit } from "../lib/rateLimit.js";
import { PROVIDERS, isConfigured, authorizeUrl, fetchProfile } from "../lib/oauth.js";

const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 40 });

const STATE_COOKIE = "foundrx_oauth";
const cookieOpts = { httpOnly: true, sameSite: "lax", secure: config.isProduction, path: "/api/auth/oauth" };

const AVATAR_COLORS = ["#4F46E5", "#0EA5E9", "#10B981", "#F59E0B", "#EC4899", "#8B5CF6", "#14B8A6", "#EF4444"];
const colorFor = (s) => AVATAR_COLORS[[...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % AVATAR_COLORS.length];

// Browser redirects back to the login page; the page turns the code into a readable message.
const fail = (res, code, provider) => {
  const q = new URLSearchParams({ oauth_error: code });
  if (provider && PROVIDERS[provider]) q.set("provider", PROVIDERS[provider].label);
  res.redirect(`/login?${q}`);
};

// GET /api/auth/oauth/:provider  -> send the browser to Google / GitHub
router.get("/:provider", limiter, (req, res) => {
  const { provider } = req.params;
  if (!PROVIDERS[provider]) return fail(res, "failed");
  if (!isConfigured(provider)) return fail(res, "not_configured", provider);

  const state = crypto.randomBytes(24).toString("base64url");
  // The state is bound to this browser through a short-lived cookie, which blocks forged callbacks (CSRF).
  res.cookie(STATE_COOKIE, `${provider}.${state}`, { ...cookieOpts, maxAge: 10 * 60 * 1000 });
  res.redirect(authorizeUrl(provider, state));
});

// GET /api/auth/oauth/:provider/callback  <- the provider sends the browser back here
router.get("/:provider/callback", limiter, async (req, res) => {
  const { provider } = req.params;
  if (!PROVIDERS[provider] || !isConfigured(provider)) return fail(res, "failed");

  const saved = req.cookies?.[STATE_COOKIE];
  res.clearCookie(STATE_COOKIE, cookieOpts);

  if (typeof req.query.error === "string") return fail(res, "denied", provider);
  const { code, state } = req.query;
  const [savedProvider, savedState] = String(saved ?? "").split(".");
  const stateOk =
    typeof code === "string" && typeof state === "string" && savedProvider === provider && savedState &&
    savedState.length === state.length && crypto.timingSafeEqual(Buffer.from(savedState), Buffer.from(state));
  if (!stateOk) return fail(res, "state", provider);

  let profile;
  try {
    profile = await fetchProfile(provider, code);
  } catch (err) {
    console.error(`[oauth:${provider}]`, err.message);
    return fail(res, "failed", provider);
  }
  const email = profile.email?.trim().toLowerCase();
  if (!email) return fail(res, "no_email", provider);

  try {
    const user = await resolveUser(provider, profile, email);
    if (!user) return fail(res, "email_in_use", provider);
    setSessionCookie(res, user);
    // The client guard sends people whose profile isn't finished to /onboarding.
    res.redirect("/dashboard");
  } catch (err) {
    console.error(`[oauth:${provider}]`, err);
    fail(res, "failed", provider);
  }
});

/**
 * Find or create the FOUNDRX user for a provider identity. Returns { id, role } or null when the email already
 * belongs to a password account that has never proven it owns that mailbox (we don't verify emails at sign-up,
 * so auto-linking could let someone pre-register your address and take over your Google sign-in).
 */
async function resolveUser(provider, profile, email) {
  const linked = await one(
    "SELECT u.id, u.role FROM oauth_identities o JOIN users u ON u.id = o.user_id WHERE o.provider = ? AND o.provider_user_id = ?",
    [provider, profile.id]
  );
  if (linked) return linked;

  const existing = await one("SELECT id, role FROM users WHERE email = ?", [email]);
  if (existing) {
    const verified = await one("SELECT 1 AS ok FROM oauth_identities WHERE user_id = ? LIMIT 1", [existing.id]);
    if (!verified) return null;
    await query("INSERT INTO oauth_identities (provider, provider_user_id, user_id, email) VALUES (?, ?, ?, ?)", [provider, profile.id, existing.id, email]);
    return existing;
  }

  const name = (profile.name || email.split("@")[0]).slice(0, 120);
  return transaction(async (tx) => {
    const r = await tx.query("INSERT INTO users (email, password_hash) VALUES (?, NULL)", [email]);
    await tx.query("INSERT INTO profiles (user_id, full_name, avatar_color) VALUES (?, ?, ?)", [r.insertId, name.length >= 2 ? name : email, colorFor(email)]);
    await tx.query("INSERT INTO oauth_identities (provider, provider_user_id, user_id, email) VALUES (?, ?, ?, ?)", [provider, profile.id, r.insertId, email]);
    return { id: r.insertId, role: "member" };
  });
}

export default router;
