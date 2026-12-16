// Creates server/.env from server/.env.example with fresh random secrets.
// Leaves an existing server/.env untouched.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const dir = path.join(__dirname, "..", "server");
const target = path.join(dir, ".env");

if (fs.existsSync(target)) {
  console.log("server/.env already exists, leaving it as is.");
  process.exit(0);
}

const env = fs
  .readFileSync(path.join(dir, ".env.example"), "utf8")
  .replace(/^SESSION_SECRET=.*$/m, `SESSION_SECRET=${crypto.randomBytes(32).toString("hex")}`);

fs.writeFileSync(target, env, { mode: 0o600 });
console.log("Created server/.env with a random SESSION_SECRET.");
console.log("Next: open server/.env and set DB_PASSWORD to your MySQL root password (the one MySQL Workbench uses).");
