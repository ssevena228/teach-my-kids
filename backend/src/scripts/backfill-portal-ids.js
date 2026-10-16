import "dotenv/config";
import { connectDB, disconnectDB, query } from "../config/db.js";
import { ensurePortalAccount } from "../models/portal-account.model.js";

// Safe to rerun: preserves all existing IDs, credentials, tokens and access restrictions.
// This script reserves missing IDs only; it does not send activation emails.
const run = async () => {
  if (!(await connectDB())) throw new Error("Database connection failed.");
  const teachers = await query("SELECT tr.id FROM teacher_registrations tr LEFT JOIN portal_accounts pa ON pa.teacher_id=tr.id WHERE tr.verification_status='verified' AND tr.deleted_at IS NULL AND pa.id IS NULL");
  const students = await query("SELECT sr.id FROM student_registrations sr LEFT JOIN portal_accounts pa ON pa.student_id=sr.id WHERE sr.deleted_at IS NULL AND pa.id IS NULL AND EXISTS (SELECT 1 FROM assignments a WHERE a.student_enquiry_id=sr.id)");
  for (const [role, profiles] of [["teacher", teachers], ["student", students]]) {
    for (const { id } of profiles) await ensurePortalAccount({ role, profileId: id, approvedBy: "portal-id-backfill" });
    console.log(`Reserved ${profiles.length} missing ${role} IDs.`);
  }
};
run().catch((error) => { console.error(`Portal ID backfill failed: ${error.message}`); process.exitCode = 1; }).finally(() => disconnectDB());
