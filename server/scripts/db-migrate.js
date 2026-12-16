// Applies the SQL files in database/migrations/ to the existing database. Unlike db:reset it KEEPS your data.
// Every migration is written to be safe to run more than once.
// Usage: npm run db:migrate   (from server/, or from the repo root)
import fs from "node:fs/promises";
import path from "node:path";
import mysql from "mysql2/promise";
import { config, SERVER_ROOT } from "../src/config.js";

const { database, ...connection } = config.db;
const conn = await mysql.createConnection({ ...connection, multipleStatements: true });

try {
  const dir = path.join(SERVER_ROOT, "database", "migrations");
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    const sql = await fs.readFile(path.join(dir, file), "utf8");
    await conn.query(sql.replaceAll("USE foundrx_app;", `USE \`${database}\`;`));
    console.log(`Applied ${file}`);
  }
  console.log(`Database "${database}" is up to date.`);
} catch (err) {
  console.error("Migration failed:", err.message);
  process.exitCode = 1;
} finally {
  await conn.end();
}
