import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validate } from "../middleware/validate.js";
import { requireAuth } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimiters.js";
import { upload } from "../middleware/upload.js";
import { authRegister, authLogin } from "../validators/schemas.js";
import * as authController from "../controllers/authController.js";

const router = Router();
router.post(
  "/register",
  authLimiter,
  upload.single("logo"),
  validate({ body: authRegister }),
  asyncHandler(authController.register),
);
router.post(
  "/login",
  authLimiter,
  validate({ body: authLogin }),
  asyncHandler(authController.login),
);
router.post("/logout", authController.logout);
router.get("/me", requireAuth, authController.me);

export default router;
