import { Router } from "express";
import { createStudentRegistration, createTeacherRegistration, downloadTeacherResume, listStudents, listTeachers, viewTeacherResume } from "../controllers/registration.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";
import { uploadResume } from "../middleware/upload.middleware.js";

const router = Router();
const markAdminSubmission = (req, res, next) => { void res; req.adminSubmission = true; next(); };

router.post("/students", createStudentRegistration);
router.post("/teachers", uploadResume.single("resume"), createTeacherRegistration);
router.post("/admin/students", requireAdmin, markAdminSubmission, createStudentRegistration);
router.post("/admin/teachers", requireAdmin, markAdminSubmission, uploadResume.single("resume"), createTeacherRegistration);
router.get("/students", requireAdmin, listStudents);
router.get("/teachers", requireAdmin, listTeachers);
router.get("/teachers/:id/resume/view", requireAdmin, viewTeacherResume);
router.get("/teachers/:id/resume", requireAdmin, downloadTeacherResume);

export default router;
