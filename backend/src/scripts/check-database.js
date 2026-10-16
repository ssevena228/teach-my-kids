import "dotenv/config";
import { readdir } from "node:fs/promises";
import { connectDB, disconnectDB, getPool } from "../config/db.js";

try {
  if (!await connectDB()) throw new Error("Database connection failed.");
  const pool = getPool();
  const [server] = await pool.query("SELECT VERSION() version, DATABASE() database_name");
  const [tls] = await pool.query("SHOW SESSION STATUS LIKE 'Ssl_cipher'");
  const [tables] = await pool.query("SELECT COUNT(*) count FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE'");
  const [migrationTable] = await pool.query("SELECT COUNT(*) count FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='schema_migrations'");
  const applied = migrationTable[0].count ? (await pool.query("SELECT version FROM schema_migrations"))[0].map((row) => row.version) : [];
  const expected = (await readdir(new URL("../../sql/migrations/", import.meta.url))).filter((name) => /^\d+.*\.sql$/.test(name)).sort();
  console.log(JSON.stringify({ ...server[0], tlsCipher: tls[0]?.Value || null, tables: Number(tables[0].count), appliedMigrations: applied.length, pendingMigrations: expected.filter((name) => !applied.includes(name)) }, null, 2));
} catch (error) {
  console.error(`Database check failed: ${error.message}`);
  process.exitCode = 1;
} finally { await disconnectDB(); }
