import crypto from "node:crypto";
import { config } from "../config.js";
import { HttpError } from "./http.js";

export const SESSION_COOKIE = "foundrx_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function sign(data) {
  return crypto.createHmac("sha256", config.sessionSecret).update(data).digest("base64url");
}

/** Stateless signed token: base64url(payload).signature */
export function createSessionToken(user) {
  const payload = Buffer.from(
    JSON.stringify({ id: user.id, role: user.role, exp: Date.now() + SESSION_TTL_MS })
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token) {
  if (typeof token !== "string") return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;

  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  // Constant-time comparison so the signature can't be guessed byte by byte.
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.exp || Date.now() > data.exp) return null;
    return { id: data.id, role: data.role };
  } catch {
    return null;
  }
}

export function setSessionCookie(res, user) {
  res.cookie(SESSION_COOKIE, createSessionToken(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: config.isProduction,
    maxAge: SESSION_TTL_MS,
    path: "/",
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, { httpOnly: true, sameSite: "lax", secure: config.isProduction, path: "/" });
}

function readSession(req) {
  return verifySessionToken(req.cookies?.[SESSION_COOKIE]);
}

export function requireAuth(req, _res, next) {
  const session = readSession(req);
  if (!session) return next(new HttpError(401, "Please sign in to continue."));
  req.user = session;
  next();
}

export function optionalAuth(req, _res, next) {
  req.user = readSession(req);
  next();
}
