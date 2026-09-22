import { Router } from "express";
import { createFeaturedProfile, deleteFeaturedProfile, listFeaturedProfiles, listPublicFeaturedProfiles, updateFeaturedProfile } from "../controllers/featured-profile.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";
import { uploadFeaturedImage } from "../middleware/upload.middleware.js";

const router = Router();

router.get("/", listPublicFeaturedProfiles);
router.get("/admin", requireAdmin, listFeaturedProfiles);
router.post("/", requireAdmin, uploadFeaturedImage.single("image"), createFeaturedProfile);
router.put("/:id", requireAdmin, uploadFeaturedImage.single("image"), updateFeaturedProfile);
router.delete("/:id", requireAdmin, deleteFeaturedProfile);

export default router;
