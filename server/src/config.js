import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const here = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_ROOT = path.resolve(here, "..");

dotenv.config({ path: path.join(SERVER_ROOT, ".env"), quiet: true });

const env = process.env;
// A local MySQL 8 (the one MySQL Workbench connects to) uses caching_sha2_password, whose first login needs
// either TLS or an RSA key exchange. On loopback the traffic never leaves this machine, so that is safe there.
const dbHost = env.DB_HOST || "127.0.0.1";
const isLoopback = ["127.0.0.1", "localhost", "::1"].includes(dbHost);

// Public address of the site, used to build the OAuth callback URLs. On Vercel it falls back to the deployment's domain.
const vercelHost = env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL;
const appUrl = (env.APP_URL || (vercelHost ? `https://${vercelHost}` : "http://localhost:5173")).replace(/\/+$/, "");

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
    host: dbHost,
    port: Number(env.DB_PORT || 3306),
    user: env.DB_USER || "root",
    password: env.DB_PASSWORD || "",
    database: env.DB_NAME || "foundrx_app",
    // Cloud MySQL (TiDB Cloud, Aiven, ...) requires TLS. DB_SSL_CA is only needed
    // when the provider's certificate isn't signed by a public CA (e.g. Aiven).
    ...(isLoopback && env.DB_SSL !== "true" && { allowPublicKeyRetrieval: true }),
    ...(env.DB_SSL === "true" && {
      ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true, ...(env.DB_SSL_CA && { ca: env.DB_SSL_CA.replace(/\\n/g, "\n") }) },
    }),
  },
  appUrl,
  // Social sign-in. A provider is "configured" once both its id and secret are set.
  oauth: {
    google: { clientId: env.GOOGLE_CLIENT_ID || "", clientSecret: env.GOOGLE_CLIENT_SECRET || "" },
    github: { clientId: env.GITHUB_CLIENT_ID || "", clientSecret: env.GITHUB_CLIENT_SECRET || "" },
  },
  onVercel: Boolean(env.VERCEL),
  uploadsDir: path.join(SERVER_ROOT, "uploads"),
  clientDist: path.resolve(SERVER_ROOT, "..", "client", "dist"),
};
