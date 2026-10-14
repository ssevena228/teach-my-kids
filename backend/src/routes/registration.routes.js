import { Router } from "express";
import rateLimit from "express-rate-limit";
import { createStudentRegistration, createTeacherRegistration, downloadTeacherResume, listStudents, listTeachers, viewTeacherResume } from "../controllers/registration.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";
import { uploadResume } from "../middleware/upload.middleware.js";

const router = Router();
const markAdminSubmission = (req, res, next) => { void res; req.adminSubmission = true; next(); };
const publicRegistrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many submissions. Please try again later or contact our team." },
});

router.post("/students", publicRegistrationLimiter, createStudentRegistration);
router.post("/teachers", publicRegistrationLimiter, uploadResume.single("resume"), createTeacherRegistration);
router.post("/admin/students", requireAdmin, markAdminSubmission, createStudentRegistration);
router.post("/admin/teachers", requireAdmin, markAdminSubmission, uploadResume.single("resume"), createTeacherRegistration);
router.get("/students", requireAdmin, listStudents);
router.get("/teachers", requireAdmin, listTeachers);
router.get("/teachers/:id/resume/view", requireAdmin, viewTeacherResume);
router.get("/teachers/:id/resume", requireAdmin, downloadTeacherResume);

export default router;
