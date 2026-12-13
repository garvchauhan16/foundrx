import { HttpError } from "./http.js";

/**
 * Simple in-memory fixed-window rate limiter (per IP + route).
 * Fine for a single server process; use Redis or similar if you run several.
 */
export function rateLimit({ windowMs, max, message = "Too many attempts. Please wait a moment and try again." }) {
  const hits = new Map();

  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) if (entry.reset <= now) hits.delete(key);
  }, windowMs).unref();

  return (req, _res, next) => {
    const key = `${req.ip}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.reset <= now) {
      entry = { count: 0, reset: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) return next(new HttpError(429, message));
    next();
  };
}
