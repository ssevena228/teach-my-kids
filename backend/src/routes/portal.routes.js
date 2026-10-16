import { Router } from "express";
import { activatePortal, portalLogin, portalLogout, portalSession, updatePortalPassword } from "../controllers/portal-auth.controller.js";
import { updatePortalTeacherAvailability, getPortalDashboard, listPortalNotifications, markAllPortalNotificationsRead, markPortalNotificationRead, streamPortalNotifications } from "../controllers/portal.controller.js";
import { requirePortalRole, requirePortalUser } from "../middleware/portal-auth.middleware.js";

const router = Router();
router.post("/auth/login", portalLogin);
router.post("/auth/activate", activatePortal);
router.get("/auth/session", requirePortalUser, portalSession);
router.post("/auth/logout", portalLogout);
router.post("/auth/change-password", requirePortalUser, updatePortalPassword);
router.patch("/teacher/availability", requirePortalUser, requirePortalRole("teacher"), updatePortalTeacherAvailability);
router.get("/dashboard", requirePortalUser, getPortalDashboard);
router.get("/notifications", requirePortalUser, listPortalNotifications);
router.patch("/notifications/read-all", requirePortalUser, markAllPortalNotificationsRead);
router.patch("/notifications/:id/read", requirePortalUser, markPortalNotificationRead);
router.get("/notifications/stream", requirePortalUser, streamPortalNotifications);
export default router;
