import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  createEnquiry,
  createReview,
  deleteReview,
  getAdminHomepage,
  getHomepage,
  listEnquiries,
  listReviews,
  updateEnquiryStatus,
  updateHomepage,
  updateReview,
} from "../controllers/homepage.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

const enquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many requests. Please try again later." },
});

router.get("/", getHomepage);
router.post("/enquiries", enquiryLimiter, createEnquiry);

router.use(requireAdmin);
router.get("/admin", getAdminHomepage);
router.get("/admin/reviews", listReviews);
router.post("/admin/reviews", createReview);
router.patch("/admin/reviews/:id", updateReview);
router.delete("/admin/reviews/:id", deleteReview);
router.put("/admin", updateHomepage);
router.get("/enquiries", listEnquiries);
router.patch("/enquiries/:id", updateEnquiryStatus);

export default router;
