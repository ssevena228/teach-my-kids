import { dashboardAssignmentData } from "../models/assignment.model.js";
import { countNewHomepageEnquiries } from "../models/homepage.model.js";
import { countUnreadNotifications, listNotificationsFor, markAllNotificationsReadFor, markNotificationReadById } from "../models/notification.model.js";
import { dashboardRegistrationData } from "../models/registration.model.js";
import { countActiveSubjects } from "../models/subject.model.js";
import { subscribeToAdminNotifications } from "../services/notification.service.js";
import { isDatabaseReady } from "../config/db.js";
import { isValidId } from "../utils/database.js";

const ensureDatabase = (res) => {
  if (isDatabaseReady()) return true;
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
    const [registrations, assignmentData, openHomepageEnquiries, activeSubjects] = await Promise.all([
      dashboardRegistrationData({ today, sevenDaysAgo, now, nextSevenDays }), dashboardAssignmentData(now, nextSevenDays),
      countNewHomepageEnquiries(), countActiveSubjects(),
    ]);
    const { studentCounts, teacherCounts, recentStudents, recentTutors, upcomingFollowUps, studentTrend, teacherTrend } = registrations;
    const { counts: assignmentCounts, upcomingDemos } = assignmentData;
    const totalStudents=Number(studentCounts.total),newStudents=Number(studentCounts.new_count||0),studentsToday=Number(studentCounts.today_count||0),totalTutors=Number(teacherCounts.total),pendingTutors=Number(teacherCounts.pending_count||0),availableTutors=Number(teacherCounts.available_count||0),activeAssignments=Number(assignmentCounts.total),activeTuitions=Number(assignmentCounts.tuition_count||0),upcomingDemoCount=Number(assignmentCounts.demo_count||0);

    const studentByDay = new Map(studentTrend.map((item) => [item.day, Number(item.count)]));
    const tutorByDay = new Map(teacherTrend.map((item) => [item.day, Number(item.count)]));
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
    const [notifications, unreadCount] = await Promise.all([listNotificationsFor(req.user.username), countUnreadNotifications(req.user.username)]);
    return res.json({ success: true, unreadCount, notifications });
  } catch (error) { return next(error); }
};

export const markNotificationRead = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid notification." });
  try {
    if (!(await markNotificationReadById(req.params.id, req.user.username))) return res.status(404).json({ success: false, message: "Notification not found." });
    return res.json({ success: true });
  } catch (error) { return next(error); }
};

export const markAllNotificationsRead = async (req, res, next) => {
  if (!ensureDatabase(res)) return;
  try {
    await markAllNotificationsReadFor(req.user.username);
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
