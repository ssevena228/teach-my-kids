import { createPortalInvitation, findPortalAccountForProfile } from "../models/portal-account.model.js";
import { sendPortalInvitation, sendTeacherStatusNotification } from "./email.service.js";

export const createTeacherStatusNotifier = ({ findAccount = findPortalAccountForProfile, createInvitation = createPortalInvitation, sendInvitation = sendPortalInvitation, sendStatus = sendTeacherStatusNotification } = {}) => async (teacher, previousStatus, approvedBy) => {
  const status = teacher.verificationStatus;
  if (status === previousStatus) return null;
  try {
    if (["rejected", "suspended"].includes(status)) return await sendStatus(teacher, status);
    if (status !== "verified") return null;
    const existing = await findAccount("teacher", teacher._id);
    // Approval must not restore access that an administrator suspended or revoked.
    if (existing && ["suspended", "revoked"].includes(existing.accessStatus)) return { status: "access_restricted" };
    const { account, token } = await createInvitation({ role: "teacher", profileId: teacher._id, approvedBy });
    return await sendInvitation("teacher", teacher, account, token, { approved: true });
  } catch {
    console.error("Teacher status email failed. Check email configuration.");
    return { status: "failed" };
  }
};

export const notifyTeacherStatusChange = createTeacherStatusNotifier();
