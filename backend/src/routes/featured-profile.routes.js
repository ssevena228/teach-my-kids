import { Router } from "express";
import { createFeaturedProfile, deleteFeaturedProfile, listFeaturedProfiles, listPublicFeaturedProfiles, updateFeaturedProfile } from "../controllers/featured-profile.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";
import { uploadFeaturedImage } from "../middleware/upload.middleware.js";

const router = Router();

router.get("/", listPublicFeaturedProfiles);
router.get("/admin", requireAdmin, listFeaturedProfiles);
const profilePhotoFields = uploadFeaturedImage.fields([{ name: "image", maxCount: 1 }, { name: "galleryImages", maxCount: 2 }]);

router.post("/", requireAdmin, profilePhotoFields, createFeaturedProfile);
router.put("/:id", requireAdmin, profilePhotoFields, updateFeaturedProfile);
router.delete("/:id", requireAdmin, deleteFeaturedProfile);

export default router;
