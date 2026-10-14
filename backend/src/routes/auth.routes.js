import { Router } from "express";
import { changePassword, getSession, login, logout } from "../controllers/auth.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

router.use((req, res, next) => {
  void req;
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Pragma", "no-cache");
  next();
});

router.post("/login", login);
router.get("/session", requireAdmin, getSession);
router.post("/change-password", requireAdmin, changePassword);
router.post("/logout", logout);

export default router;
