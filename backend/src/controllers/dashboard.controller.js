import mongoose from "mongoose";
import { Assignment } from "../models/assignment.model.js";
import { Enquiry } from "../models/homepage.model.js";
import { Notification } from "../models/notification.model.js";
import { StudentRegistration, TeacherRegistration } from "../models/registration.model.js";
import { Subject } from "../models/subject.model.js";
import { subscribeToAdminNotifications } from "../services/notification.service.js";

const ensureDatabase = (res) => {
  if (mongoose.connection.readyState === 1) return true;
  res.status(503).json({ success: false, message: "Dashboard service is temporarily unavailable." });
  return false;
};
const startOfToday = () => { const date = new Date(); date.setHours(0, 0, 0, 0); return date; };
const dayKey = (date) => new Date(date).toISOString().slice(0, 10);

export const getDashboardOverview = async (req, res, next) => {
  void req;
  if (!ensureDatabase(res)) return;
  const now = new Date();
  const today = startOfToday();
  const sevenDaysAgo = new Date(today); sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const nextSevenDays = new Date(now); nextSevenDays.setDate(nextSevenDays.getDate() + 7);
  try {
    const [
      totalStudents, newStudents, studentsToday, totalTutors, pendingTutors, availableTutors,
      activeAssignments, activeTuitions, upcomingDemoCount, openHomepageEnquiries, activeSubjects,
      recentStudents, recentTutors, upcomingFollowUps, upcomingDemos, studentTrend, tutorTrend,
    ] = await Promise.all([
      StudentRegistration.countDocuments({ deletedAt: null }),
      StudentRegistration.countDocuments({ deletedAt: null, status: "new" }),
      StudentRegistration.countDocuments({ deletedAt: null, createdAt: { $gte: today } }),
      TeacherRegistration.countDocuments({ deletedAt: null }),
      TeacherRegistration.countDocuments({ deletedAt: null, verificationStatus: "pending_review" }),
      TeacherRegistration.countDocuments({ deletedAt: null, verificationStatus: "verified", availabilityStatus: { $in: ["available", "partially_available"] } }),
      Assignment.countDocuments({ active: true }),
      Assignment.countDocuments({ active: true, status: "tuition_started" }),
      Assignment.countDocuments({ active: true, status: { $in: ["demo_scheduled", "demo_rescheduled"] }, demoScheduledAt: { $gte: now } }),
      Enquiry.countDocuments({ status: "new" }),
      Subject.countDocuments({ isActive: true }),
      StudentRegistration.find({ deletedAt: null }).select("fullName guardianName classGrade subjects subjectSelection status locality createdAt").sort({ createdAt: -1 }).limit(5).lean(),
      TeacherRegistration.find({ deletedAt: null }).select("fullName highestQualification subjects verificationStatus availabilityStatus createdAt").sort({ createdAt: -1 }).limit(5).lean(),
      StudentRegistration.find({ deletedAt: null, nextFollowUpAt: { $gte: now, $lte: nextSevenDays }, status: { $nin: ["closed", "not_interested"] } }).select("fullName contactNumber status nextFollowUpAt").sort({ nextFollowUpAt: 1 }).limit(5).lean(),
      Assignment.find({ active: true, status: { $in: ["demo_scheduled", "demo_rescheduled"] }, demoScheduledAt: { $gte: now, $lte: nextSevenDays } }).select("studentEnquiryId tutorId subjects demoScheduledAt status").sort({ demoScheduledAt: 1 }).limit(5).populate("studentEnquiryId", "fullName").populate("tutorId", "fullName").lean(),
      StudentRegistration.aggregate([{ $match: { deletedAt: null, createdAt: { $gte: sevenDaysAgo } } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } }]),
      TeacherRegistration.aggregate([{ $match: { deletedAt: null, createdAt: { $gte: sevenDaysAgo } } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } }]),
    ]);

    const studentByDay = new Map(studentTrend.map((item) => [item._id, item.count]));
    const tutorByDay = new Map(tutorTrend.map((item) => [item._id, item.count]));
    const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(sevenDaysAgo); date.setDate(date.getDate() + index);
      const key = dayKey(date);
      return { date: key, students: studentByDay.get(key) || 0, tutors: tutorByDay.get(key) || 0 };
    });

    return res.json({
      success: true,
      metrics: { totalStudents, newStudents, studentsToday, totalTutors, pendingTutors, availableTutors, activeAssignments, activeTuitions, upcomingDemoCount, openHomepageEnquiries, activeSubjects },
      recentStudents, recentTutors, upcomingFollowUps, upcomingDemos, weeklyActivity, generatedAt: new Date(),
    });
  } catch (error) { return next(error); }
};

export const listNotifications = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find().sort({ createdAt: -1 }).limit(30).lean(),
      Notification.countDocuments({ readBy: { $ne: req.user.username } }),
    ]);
    return res.json({ success: true, unreadCount, notifications: notifications.map((notification) => ({ ...notification, read: notification.readBy?.includes(req.user.username) || false, readBy: undefined })) });
  } catch (error) { return next(error); }
};

export const markNotificationRead = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid notification." });
  try {
    const notification = await Notification.findByIdAndUpdate(req.params.id, { $addToSet: { readBy: req.user.username } }, { new: true });
    if (!notification) return res.status(404).json({ success: false, message: "Notification not found." });
    return res.json({ success: true });
  } catch (error) { return next(error); }
};

export const markAllNotificationsRead = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try {
    await Notification.updateMany({ readBy: { $ne: req.user.username } }, { $addToSet: { readBy: req.user.username } });
    return res.json({ success: true });
  } catch (error) { return next(error); }
};

export const streamNotifications = (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();
  res.write("retry: 5000\n\n");
  const send = (notification) => res.write(`data: ${JSON.stringify({ ...notification, read: false, readBy: undefined })}\n\n`);
  const unsubscribe = subscribeToAdminNotifications(send);
  const heartbeat = setInterval(() => res.write(": keep-alive\n\n"), 25000);
  req.on("close", () => { clearInterval(heartbeat); unsubscribe(); });
};
