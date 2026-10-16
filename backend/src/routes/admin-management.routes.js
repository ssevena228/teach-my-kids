import { previewAssignmentFinance } from "../controllers/assignment-finance.controller.js";
import { Router } from "express";
import { permanentlyDeleteStudentProfile, permanentlyDeleteTutorProfile, restoreStudentProfile, restoreTutorProfile, assignTutor, deleteStudentProfile, deleteTutorProfile, getStudentProfile, getTutorProfile, listAssignableTutors, reassignTutor, updateStudentProfile, updateStudentStatus, updateTutorProfile, updateTutorStatus } from "../controllers/admin-management.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";
import { uploadResume } from "../middleware/upload.middleware.js";
import { getDashboardOverview, listNotifications, markAllNotificationsRead, markNotificationRead, streamNotifications } from "../controllers/dashboard.controller.js";
import { changePortalAccess, getPortalAccess, invitePortalUser } from "../controllers/portal-access.controller.js";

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
router.post("/students/:id/restore", restoreStudentProfile);
router.delete("/students/:id/permanent", permanentlyDeleteStudentProfile);
router.patch("/students/:id/status", updateStudentStatus);
router.get("/tutors/options", listAssignableTutors);
router.get("/tutors/:id", getTutorProfile);
router.put("/tutors/:id", uploadResume.single("resume"), updateTutorProfile);
router.delete("/tutors/:id", deleteTutorProfile);
router.post("/tutors/:id/restore", restoreTutorProfile);
router.delete("/tutors/:id/permanent", permanentlyDeleteTutorProfile);
router.patch("/tutors/:id/status", updateTutorStatus);
router.post("/assignments/calculate-finance", previewAssignmentFinance);
router.post("/assignments", assignTutor);
router.post("/assignments/:id/reassign", reassignTutor);
router.get("/portal-access/:role/:profileId", getPortalAccess);
router.post("/portal-access/invite", invitePortalUser);
router.patch("/portal-access", changePortalAccess);

export default router;
