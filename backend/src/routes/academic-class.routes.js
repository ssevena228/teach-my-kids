import { Router } from "express";
import { createClass, deleteClass, listAdminClasses, listPublicClasses, updateClass } from "../controllers/academic-class.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", listPublicClasses);
router.get("/admin", requireAdmin, listAdminClasses);
router.post("/", requireAdmin, createClass);
router.put("/:id", requireAdmin, updateClass);
router.delete("/:id", requireAdmin, deleteClass);

export default router;
