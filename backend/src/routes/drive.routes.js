import { Router } from "express";
import { requireAdmin } from "../middleware/auth.middleware.js";
import { driveCallback, driveConnectUrl, driveDisconnect, driveStatus } from "../controllers/drive.controller.js";
const router = Router();
router.get("/oauth/callback", requireAdmin, driveCallback);
router.get("/status", requireAdmin, driveStatus);
router.get("/connect-url", requireAdmin, driveConnectUrl);
router.delete("/connection", requireAdmin, driveDisconnect);
export default router;
