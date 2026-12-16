import fs from "node:fs";
import path from "node:path";
import express from "express";
import cookieParser from "cookie-parser";
import { config } from "./config.js";
import { checkDatabase } from "./db.js";
import { HttpError } from "./lib/http.js";

import authRoutes from "./routes/auth.js";
import oauthRoutes from "./routes/oauth.js";
import metaRoutes from "./routes/meta.js";
import builderRoutes from "./routes/builders.js";
import startupRoutes from "./routes/startups.js";
import applicationRoutes from "./routes/applications.js";
import connectionRoutes from "./routes/connections.js";
import teamRoutes from "./routes/teams.js";
import projectRoutes from "./routes/projects.js";
import milestoneRoutes from "./routes/milestones.js";
import notificationRoutes from "./routes/notifications.js";
import messageRoutes from "./routes/messages.js";
import analyticsRoutes from "./routes/analytics.js";
import bookmarkRoutes from "./routes/bookmarks.js";
import insightRoutes from "./routes/insights.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  // Behind Vercel's proxy, trust X-Forwarded-For so req.ip (used by the rate limiter) is the real visitor.
  app.set("trust proxy", config.onVercel ? true : "loopback");

  // Basic security headers
  app.use((_req, res, next) => {
    res.set({
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    });
    next();
  });

  app.use(express.json({ limit: "2mb" })); // room for a base64 avatar
  app.use(cookieParser());

  // Uploaded avatars
  app.use("/uploads", express.static(config.uploadsDir, { maxAge: "7d", index: false }));

  app.get("/api/health", async (_req, res) => {
    res.json({ status: "ok", database: await checkDatabase(), time: new Date().toISOString() });
  });

  app.use("/api/auth/oauth", oauthRoutes);
  app.use("/api/auth", authRoutes);
  app.use("/api/meta", metaRoutes);
  app.use("/api/builders", builderRoutes);
  app.use("/api/startups", startupRoutes);
  app.use("/api/applications", applicationRoutes);
  app.use("/api/connections", connectionRoutes);
  app.use("/api/teams", teamRoutes);
  app.use("/api/projects", projectRoutes);
  app.use("/api/milestones", milestoneRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/messages", messageRoutes);
  app.use("/api/analytics", analyticsRoutes);
  app.use("/api/bookmarks", bookmarkRoutes);
  app.use("/api/insights", insightRoutes);

  app.use("/api", (req, _res, next) => next(new HttpError(404, `No API route for ${req.method} ${req.originalUrl}`)));

  // In production, serve the built React app and let React Router handle page URLs.
  const indexHtml = path.join(config.clientDist, "index.html");
  if (fs.existsSync(indexHtml)) {
    app.use(express.static(config.clientDist, { index: false }));
    app.use((req, res, next) => (req.method === "GET" ? res.sendFile(indexHtml) : next()));
  }

  // Central error handler: known errors keep their status; unknown ones become a generic 500.
  app.use((err, _req, res, _next) => {
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: err.message, details: err.details });
    }
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON body." });
    if (err.type === "entity.too.large") return res.status(413).json({ error: "Request is too large." });
    if (err.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "That already exists." });
    if (err.code === "ECONNREFUSED" || err.code === "ER_ACCESS_DENIED_ERROR") {
      console.error("[db]", err.code);
      return res.status(503).json({ error: "The database is not reachable. Is MySQL running?" });
    }
    console.error("[error]", err);
    res.status(500).json({ error: "Something went wrong on our side." });
  });

  return app;
}
