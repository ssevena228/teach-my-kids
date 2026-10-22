import { sendStudentAssignmentNotification } from "./email.service.js";

// Called after commit. Delivery failures must not undo a saved assignment.
export const createStudentAssignmentNotifier = ({ send = sendStudentAssignmentNotification } = {}) => async (assignment, previousStatus = null) => {
  if (!assignment || assignment.status === previousStatus) return null;
  if (!["tutor_assigned", "demo_scheduled", "tuition_started"].includes(assignment.status)) return null;
  // Demo changes aren't a new assignment; creation at the demo stage still notifies.
  if (previousStatus && assignment.status !== "tuition_started") return null;
  if (!assignment.studentEnquiryId?.email) return { status: "missing_recipient" };
  try {
    return await send(assignment, assignment.status === "tuition_started" ? "tuition_started" : "teacher_assigned");
  } catch {
    console.error("Student tuition email failed. Check email configuration.");
    return { status: "failed" };
  }
};

export const notifyStudentAssignment = createStudentAssignmentNotifier();
