import { withTransaction } from "../config/db.js";

// Claim an existing unique key instead of locking a missing row (gap lock).
// The marker and seed data commit together; concurrent processes wait on the
// same marker and skip work once the first transaction has committed.
export const runFirstInstallSeed = (key, work) => withTransaction(async (connection) => {
  const [marker] = await connection.execute(
    "INSERT IGNORE INTO application_meta (meta_key, completed_at) VALUES (?, CURRENT_TIMESTAMP(3))", [key],
  );
  if (!marker.affectedRows) return;
  await work(connection);
}, { isolationLevel: "READ COMMITTED" });
