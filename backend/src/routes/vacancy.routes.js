import { Router } from "express";
import {
  createVacancy,
  deleteVacancy,
  listPublicVacancies,
  listVacancies,
  updateVacancy,
} from "../controllers/vacancy.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/public", listPublicVacancies);
router.get("/admin", requireAdmin, listVacancies);
router.post("/", requireAdmin, createVacancy);
router.put("/:id", requireAdmin, updateVacancy);
router.delete("/:id", requireAdmin, deleteVacancy);

export default router;
