import { Router } from "express";
import { createSubject, deleteSubject, listAdminSubjects, listPublicSubjects, updateSubject } from "../controllers/subject.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", listPublicSubjects);
router.get("/admin", requireAdmin, listAdminSubjects);
router.post("/", requireAdmin, createSubject);
router.put("/:id", requireAdmin, updateSubject);
router.delete("/:id", requireAdmin, deleteSubject);

export default router;
