import mysql from "mysql2/promise";
import { config } from "../config.js";

export const pool = mysql.createPool({
  uri: config.databaseUrl,
  waitForConnections: true,
  connectionLimit: 10,
  namedPlaceholders: true,
});

export async function healthcheck() {
  const [rows] = await pool.query("SELECT 1 AS ok");
  return rows[0]?.ok === 1;
}
