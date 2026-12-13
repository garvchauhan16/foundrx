import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const here = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_ROOT = path.resolve(here, "..");

dotenv.config({ path: path.join(SERVER_ROOT, ".env"), quiet: true });

const env = process.env;

if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) {
  // No hard-coded fallback: a missing secret would let anyone forge sessions.
  console.error("SESSION_SECRET is missing or shorter than 32 characters. Set it in server/.env (see .env.example).");
  process.exit(1);
}

export const config = {
  isProduction: env.NODE_ENV === "production",
  port: Number(env.PORT || 5050),
  sessionSecret: env.SESSION_SECRET,
  enableDemoLogin: env.ENABLE_DEMO_LOGIN === "true",
  db: {
    host: env.DB_HOST || "127.0.0.1",
    port: Number(env.DB_PORT || 3306),
    user: env.DB_USER || "root",
    password: env.DB_PASSWORD || "",
    database: env.DB_NAME || "foundrx",
    // Cloud MySQL (TiDB Cloud, Aiven, ...) requires TLS. DB_SSL_CA is only needed
    // when the provider's certificate isn't signed by a public CA (e.g. Aiven).
    ...(env.DB_SSL === "true" && {
      ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true, ...(env.DB_SSL_CA && { ca: env.DB_SSL_CA.replace(/\\n/g, "\n") }) },
    }),
  },
  onVercel: Boolean(env.VERCEL),
  uploadsDir: path.join(SERVER_ROOT, "uploads"),
  clientDist: path.resolve(SERVER_ROOT, "..", "client", "dist"),
};
