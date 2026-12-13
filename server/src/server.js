import { config } from "./config.js";
import { createApp } from "./app.js";
import { checkDatabase } from "./db.js";

const app = createApp();

app.listen(config.port, async () => {
  console.log(`FOUNDRX API listening on http://localhost:${config.port}`);
  const db = await checkDatabase();
  if (db.connected) {
    console.log(`MySQL connected (${config.db.host}:${config.db.port}/${config.db.database})`);
  } else {
    console.warn(`MySQL not reachable (${db.error}). Start it with "npm run db:up" in server/.`);
  }
});
