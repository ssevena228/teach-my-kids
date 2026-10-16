import { sendPortalInvitation, sendPortalSuspensionNotification, emailDeliveryMessage } from "../services/email.service.js";
import { findTeacherById, findStudentById } from "../models/registration.model.js";
import { PORTAL_ACCESS_STATUSES, createPortalInvitation, findPortalAccountForProfile, updatePortalAccess } from "../models/portal-account.model.js";
import { isValidId } from "../utils/database.js";

const validRole = (role) => ["student", "teacher"].includes(role);
export const getPortalAccess = async (req, res, next) => {
  const role = String(req.params.role || ""); const profileId = String(req.params.profileId || "");
  if (!validRole(role) || !isValidId(profileId)) return res.status(400).json({ success: false, message: "Invalid profile." });
  try { return res.json({ success: true, account: await findPortalAccountForProfile(role, profileId) }); }
  catch (error) { return next(error); }
};
export const invitePortalUser = async (req, res, next) => {
  const role = String(req.body?.role || ""); const profileId = String(req.body?.profileId || "");
  if (!validRole(role) || !isValidId(profileId)) return res.status(400).json({ success: false, message: "Select a valid student or teacher profile." });
  try {
    const { account, token } = await createPortalInvitation({ role, profileId, approvedBy: req.user.username });
    const profile = await (role === "teacher" ? findTeacherById(profileId) : findStudentById(profileId));
    const emailDelivery = await sendPortalInvitation(role, profile, account, token);
    return res.status(201).json({ success: true, account, emailDelivery, activationPath: `/portal/activate?token=${encodeURIComponent(token)}`, message: `${account.accessStatus === "active" ? "Password reset link created." : "Portal invitation created."} ${emailDeliveryMessage(emailDelivery)}` });
  } catch (error) { return next(error); }
};
export const changePortalAccess = async (req, res, next) => {
  const role = String(req.body?.role || ""); const profileId = String(req.body?.profileId || ""); const status = String(req.body?.status || "");
  if (!validRole(role) || !isValidId(profileId) || !PORTAL_ACCESS_STATUSES.includes(status) || status === "pending_setup") return res.status(400).json({ success: false, message: "Invalid portal access update." });
  try {
    const previous = await findPortalAccountForProfile(role, profileId);
    const account = await updatePortalAccess(role, profileId, status);
    if (!account) return res.status(404).json({ success: false, message: "Portal account not found." });
    let emailDelivery = null;
    if (status === "suspended" && previous?.accessStatus !== "suspended") {
      try {
        const profile = await (role === "teacher" ? findTeacherById(profileId) : findStudentById(profileId));
        emailDelivery = await sendPortalSuspensionNotification(role, profile);
      } catch { emailDelivery = { status: "failed" }; }
    }
    return res.json({ success: true, account, emailDelivery, message: `Portal access ${status}.${emailDelivery ? ` ${emailDeliveryMessage(emailDelivery)}` : ""}` });
  } catch (error) { return next(error); }
};
