import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { connectDB, disconnectDB, getPool } from "../config/db.js";

const directory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../sql/migrations");

const run = async () => {
  if (!(await connectDB())) throw new Error("Database connection failed.");
  const pool = getPool();
  await pool.query("CREATE TABLE IF NOT EXISTS schema_migrations (version VARCHAR(120) PRIMARY KEY, applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  const [appliedRows] = await pool.query("SELECT version FROM schema_migrations");
  const applied = new Set(appliedRows.map((row) => row.version));
  const files = (await fs.readdir(directory)).filter((file) => /^\d+.*\.sql$/.test(file)).sort();

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await fs.readFile(path.join(directory, file), "utf8");
    const statements = sql.split(/;\s*(?:\r?\n|$)/).map((statement) => statement.trim()).filter(Boolean);
    for (const statement of statements) await pool.query(statement);
    await pool.execute("INSERT INTO schema_migrations (version) VALUES (?)", [file]);
    console.log(`Applied ${file}`);
  }
  console.log("Database schema is up to date.");
};

run()
  .catch((error) => { console.error(`Database migration failed: ${error.message}`); process.exitCode = 1; })
  .finally(() => disconnectDB());
