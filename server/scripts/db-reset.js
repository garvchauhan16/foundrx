// Drops and recreates every table, then loads the demo data.
// Usage: npm run db:reset   (from server/)
import fs from "node:fs/promises";
import path from "node:path";
import mysql from "mysql2/promise";
import { config, SERVER_ROOT } from "../src/config.js";

const { database, ...connection } = config.db;
const conn = await mysql.createConnection({ ...connection, multipleStatements: true });

try {
  for (const file of ["schema.sql", "seed.sql"]) {
    const sql = await fs.readFile(path.join(SERVER_ROOT, "database", file), "utf8");
    await conn.query(sql.replaceAll("USE foundrx_app;", `USE \`${database}\`;`).replace(/CREATE DATABASE IF NOT EXISTS foundrx_app/, `CREATE DATABASE IF NOT EXISTS \`${database}\``));
    console.log(`Loaded ${file}`);
  }
  console.log(`Database "${database}" is ready. Demo login: demo@foundrx.com / password123`);
} catch (err) {
  console.error("Database reset failed:", err.message);
  process.exitCode = 1;
} finally {
  await conn.end();
}
