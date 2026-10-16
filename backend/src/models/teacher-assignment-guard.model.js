// Call only while holding the teacher profile row lock in this transaction.
export const ensureTeacherSuspensionAllowed = async (connection, teacherId, verificationStatus) => {
  if (["verified", "rejected"].includes(verificationStatus)) return;
  const [active] = await connection.execute("SELECT id FROM assignments WHERE tutor_id=? AND active=1 LIMIT 1 FOR UPDATE", [teacherId]);
  if (active.length) {
    const error = new Error("Reassign all active students to another verified teacher before suspending this teacher, returning them to review, or restricting portal access.");
    error.status = 409;
    error.code = "TEACHER_HAS_ACTIVE_STUDENTS";
    throw error;
  }
};
