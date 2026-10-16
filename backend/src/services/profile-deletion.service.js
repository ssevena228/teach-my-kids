import { withTransaction } from "../config/db.js";
import { isValidId } from "../utils/database.js";

const fail = (message, status) => { const error = new Error(message); error.status = status; throw error; };

// Only archived profiles can be purged. Foreign keys remain enabled throughout;
// every database write rolls back if any dependency cannot be removed.
export const permanentlyDeleteProfile = async (role, id, confirmation) => {
  if (!["student", "teacher"].includes(role) || !isValidId(id)) fail("Invalid profile.", 400);
  if (confirmation !== "DELETE") fail('Type DELETE to confirm permanent deletion.', 400);
  const teacher = role === "teacher";
  const table = teacher ? "teacher_registrations" : "student_registrations";
  const column = teacher ? "teacher_id" : "student_id";
  const assignmentColumn = teacher ? "tutor_id" : "student_enquiry_id";
  return withTransaction(async (connection) => {
    const [profiles] = await connection.execute(`SELECT id,deleted_at FROM ${table} WHERE id=? FOR UPDATE`, [id]);
    if (!profiles.length) fail("Profile not found.", 404);
    if (!profiles[0].deleted_at) fail("Archive this profile before permanently deleting it.", 409);
    const [assignments] = await connection.execute(`SELECT id,active FROM assignments WHERE ${assignmentColumn}=? FOR UPDATE`, [id]);
    if (assignments.some((assignment) => assignment.active)) fail("Close or reassign active assignments before permanently deleting this profile.", 409);

    // Lock affected student ledgers as financial mutations use the same row lock.
    if (teacher) {
      const [students] = await connection.execute(`SELECT DISTINCT student_id FROM finance_bills WHERE teacher_id=? ORDER BY student_id`, [id]);
      for (const student of students) await connection.execute("SELECT id FROM student_registrations WHERE id=? FOR UPDATE", [student.student_id]);
    }
    const billCondition = `(b.${column}=? OR b.assignment_id IN (SELECT id FROM assignments WHERE ${assignmentColumn}=?))`;
    for (const child of ["finance_allocations", "finance_adjustments", "finance_payouts"]) {
      await connection.execute(`DELETE child FROM ${child} child JOIN finance_bills b ON b.id=child.bill_id WHERE ${billCondition}`, [id, id]);
    }
    await connection.execute(`DELETE b FROM finance_bills b WHERE ${billCondition}`, [id, id]);
    if (!teacher) {
      await connection.execute("DELETE a FROM finance_allocations a JOIN finance_receipts r ON r.id=a.receipt_id WHERE r.student_id=?", [id]);
      await connection.execute("DELETE FROM finance_receipts WHERE student_id=?", [id]);
      await connection.execute("DELETE FROM finance_billing_settings WHERE student_id=?", [id]);
    }
    // On teacher deletion, student receipts remain as unallocated credit. They
    // belong to the student and may also pay bills for other teachers.
    for (const notifications of ["notifications", "portal_notifications"]) {
      await connection.execute(`DELETE FROM ${notifications} WHERE entity_id=? OR entity_id IN (SELECT id FROM assignments WHERE ${assignmentColumn}=?)`, [id, id]);
    }
    await connection.execute(`DELETE FROM assignments WHERE ${assignmentColumn}=?`, [id]);
    if (teacher) await connection.execute("DELETE FROM featured_profiles WHERE teacher_id=?", [id]);
    // Subjects, status history, resume metadata, ledger archive markers, portal
    // accounts and their notifications are owned rows with ON DELETE CASCADE.
    await connection.execute(`DELETE FROM ${table} WHERE id=?`, [id]);
    return { deleted: true };
  });
};
