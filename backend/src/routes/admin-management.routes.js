import { Router } from "express";
import { assignTutor, deleteStudentProfile, deleteTutorProfile, getStudentProfile, getTutorProfile, listAssignableTutors, reassignTutor, updateStudentProfile, updateStudentStatus, updateTutorProfile, updateTutorStatus } from "../controllers/admin-management.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";
import { uploadResume } from "../middleware/upload.middleware.js";
import { getDashboardOverview, listNotifications, markAllNotificationsRead, markNotificationRead, streamNotifications } from "../controllers/dashboard.controller.js";

const router = Router();
router.use(requireAdmin);

router.get("/dashboard", getDashboardOverview);
router.get("/notifications", listNotifications);
router.patch("/notifications/read-all", markAllNotificationsRead);
router.patch("/notifications/:id/read", markNotificationRead);
router.get("/notifications/stream", streamNotifications);

router.get("/students/:id", getStudentProfile);
router.put("/students/:id", updateStudentProfile);
router.delete("/students/:id", deleteStudentProfile);
router.patch("/students/:id/status", updateStudentStatus);
router.get("/tutors/options", listAssignableTutors);
router.get("/tutors/:id", getTutorProfile);
router.put("/tutors/:id", uploadResume.single("resume"), updateTutorProfile);
router.delete("/tutors/:id", deleteTutorProfile);
router.patch("/tutors/:id/status", updateTutorStatus);
router.post("/assignments", assignTutor);
router.post("/assignments/:id/reassign", reassignTutor);

export default router;
