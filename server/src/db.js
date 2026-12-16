import mysql from "mysql2/promise";
import { config } from "./config.js";

export const pool = mysql.createPool({
  ...config.db,
  waitForConnections: true,
  // Each Vercel function instance gets its own pool, so keep it small there.
  connectionLimit: config.onVercel ? 3 : 10,
  dateStrings: ["DATE"], // keep DATE columns as "YYYY-MM-DD" strings
  timezone: "Z", // MySQL stores UTC; read and write timestamps as UTC
  enableKeepAlive: true,
});

// Make NOW()/CURDATE() use UTC on every connection, even if MySQL itself runs in local time.
pool.pool.on("connection", (conn) => conn.query("SET time_zone = '+00:00'"));

/** Run a parameterised query and return the rows (or the result header for writes). */
export async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

/** First row or null. */
export async function one(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] ?? null;
}

/** Run several statements atomically. `fn` receives a connection with the same query helpers. */
export async function transaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const tx = {
      query: async (sql, params = []) => (await conn.query(sql, params))[0],
      one: async (sql, params = []) => (await conn.query(sql, params))[0][0] ?? null,
    };
    const result = await fn(tx);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function checkDatabase() {
  try {
    await pool.query("SELECT 1");
    // A database created before social sign-in existed is missing this table; `npm run db:migrate` adds it.
    const [t] = await pool.query("SHOW TABLES LIKE 'oauth_identities'");
    return { connected: true, needsMigration: t.length === 0 };
  } catch (err) {
    return { connected: false, error: err.code || err.message };
  }
}

/** Same helpers as a transaction handle, for code that accepts either. */
export const direct = { query, one };
