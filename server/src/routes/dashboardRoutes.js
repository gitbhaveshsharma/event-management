import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getDashboard } from "../controllers/dashboardController.js";

const router = Router();
router.get("/", requireAuth, asyncHandler(getDashboard));
export default router;
