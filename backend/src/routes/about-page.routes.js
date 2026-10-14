import { Router } from "express";
import { getAdminAboutPage, getPublicAboutPage, updateAboutPage } from "../controllers/about-page.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", getPublicAboutPage);
router.get("/admin", requireAdmin, getAdminAboutPage);
router.put("/admin", requireAdmin, updateAboutPage);

export default router;
