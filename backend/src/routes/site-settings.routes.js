import { Router } from "express";
import { deleteSiteLogo, getSiteSettings, updateSiteLogo, updateSiteSettings } from "../controllers/site-settings.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";
import { uploadLogo } from "../middleware/upload.middleware.js";

const router = Router();

router.get("/", getSiteSettings);
router.put("/", requireAdmin, updateSiteSettings);
router.put("/logo", requireAdmin, uploadLogo.single("logo"), updateSiteLogo);
router.delete("/logo", requireAdmin, deleteSiteLogo);

export default router;
