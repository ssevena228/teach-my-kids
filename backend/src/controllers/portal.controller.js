import { getPortalFinance } from "../services/portal-finance.service.js";
import { changeTeacherAvailability } from "../services/teacher-availability.service.js";
import { findStudentById, findTeacherById } from "../models/registration.model.js";
import { listAssignmentsForStudent, listAssignmentsForTutor } from "../models/assignment.model.js";
import { countUnreadPortalNotifications, listPortalNotificationsFor, markAllPortalNotificationsReadFor, markPortalNotificationReadById } from "../models/portal-notification.model.js";
import { isValidId } from "../utils/database.js";
import { subscribeToPortalNotifications } from "../services/notification.service.js";

const withoutPrivateAdminFields = (profile) => {
  if (!profile) return null;
  const { internalNotes, deletedAt, deletedBy, statusHistory, ...safe } = profile;
  void internalNotes; void deletedAt; void deletedBy; void statusHistory;
  return safe;
};

export const safeAssignment = (assignment, role) => {
  const { history, notes, assignedBy, commissionNotes, ...safe } = assignment;
  void history; void notes; void assignedBy; void commissionNotes;
  if (role === "student") {
    delete safe.tutorFee; delete safe.tutorCommission; delete safe.commissionCycle; delete safe.platformMargin;
  } else {
    delete safe.agreedFee; delete safe.baseFee; delete safe.gstRate; delete safe.gstMode; delete safe.gstAmount; delete safe.parentTotal; delete safe.platformMargin;
  }
  return safe;
};

export const getPortalDashboard = async (req, res, next) => {
  try {
    if (req.portalUser.role === "student") {
      const [profile, assignments, finance] = await Promise.all([findStudentById(req.portalUser.studentId), listAssignmentsForStudent(req.portalUser.studentId), getPortalFinance("student", req.portalUser.studentId)]);
      return res.json({ success: true, role: "student", finance, profile: withoutPrivateAdminFields(profile), assignments: assignments.map((item) => safeAssignment(item, "student")) });
    }
    const [profile, assignments, finance] = await Promise.all([findTeacherById(req.portalUser.teacherId, { includePrivateResume: false }), listAssignmentsForTutor(req.portalUser.teacherId), getPortalFinance("teacher", req.portalUser.teacherId)]);
    return res.json({ success: true, role: "teacher", finance, profile: withoutPrivateAdminFields(profile), assignments: assignments.map((item) => safeAssignment(item, "teacher")) });
  } catch (error) { return next(error); }
};

export const listPortalNotifications = async (req, res, next) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      listPortalNotificationsFor(req.portalUser.id), countUnreadPortalNotifications(req.portalUser.id),
    ]);
    return res.json({ success: true, notifications, unreadCount });
  } catch (error) { return next(error); }
};

export const markPortalNotificationRead = async (req, res, next) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid notification." });
  try {
    if (!(await markPortalNotificationReadById(req.params.id, req.portalUser.id))) return res.status(404).json({ success: false, message: "Notification not found." });
    return res.json({ success: true });
  } catch (error) { return next(error); }
};

export const markAllPortalNotificationsRead = async (req, res, next) => {
  try { await markAllPortalNotificationsReadFor(req.portalUser.id); return res.json({ success: true }); }
  catch (error) { return next(error); }
};

export const streamPortalNotifications = (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();
  res.write("retry: 5000\n\n");
  const send = (notification) => res.write(`data: ${JSON.stringify({ ...notification, read: false, recipientAccountId: undefined })}\n\n`);
  const unsubscribe = subscribeToPortalNotifications(req.portalUser.id, send);
  const heartbeat = setInterval(() => res.write(": keep-alive\n\n"), 25000);
  req.on("close", () => { clearInterval(heartbeat); unsubscribe(); });
};

export const updatePortalTeacherAvailability = async (req, res, next) => {
  try {
    const availabilityStatus = await changeTeacherAvailability(req.portalUser.teacherId, req.body?.availabilityStatus, req.portalUser.loginId);
    return res.json({ success: true, message: "Availability updated successfully.", availabilityStatus });
  } catch (error) { return next(error); }
};
