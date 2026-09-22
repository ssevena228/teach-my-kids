import { Router } from "express";
import { getSiteSettings, updateSiteSettings } from "../controllers/site-settings.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", getSiteSettings);
router.put("/", requireAdmin, updateSiteSettings);

export default router;
