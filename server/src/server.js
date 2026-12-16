import { config } from "./config.js";
import { createApp } from "./app.js";
import { checkDatabase } from "./db.js";

const app = createApp();

app.listen(config.port, async () => {
  console.log(`FOUNDRX API listening on http://localhost:${config.port}`);
  const db = await checkDatabase();
  if (db.connected) {
    console.log(`MySQL connected (${config.db.host}:${config.db.port}/${config.db.database})`);
    if (db.needsMigration) console.warn('The database is missing the "oauth_identities" table, so sign-in will fail. Run "npm run db:migrate" (keeps your data).');
  } else {
    const hint = db.error === "ER_ACCESS_DENIED_ERROR"
      ? "DB_USER / DB_PASSWORD in server/.env don't match your MySQL login (the one you use in MySQL Workbench)."
      : db.error === "ER_BAD_DB_ERROR"
        ? 'The "foundrx_app" database doesn\'t exist yet. Run schema.sql then seed.sql in MySQL Workbench, or "npm run db:reset".'
        : "Make sure the MySQL server is running (System Settings > MySQL, or connect once in MySQL Workbench).";
    console.warn(`MySQL not reachable (${db.error}). ${hint}`);
  }
});
