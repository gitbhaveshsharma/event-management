import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { authLimiter } from "../middleware/rateLimiters.js";
import { requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { authLogin, idParams } from "../validators/schemas.js";
import { wrap } from "../controllers/routeControllerUtils.js";
import * as adminController from "../controllers/adminController.js";

const router = Router();

router.post(
  "/admin/auth/login",
  authLimiter,
  validate({ body: authLogin }),
  wrap(adminController.login),
);

router.get("/admin/stats", requireAdmin, wrap(adminController.stats));

router.get(
  "/admin/organizations",
  requireAdmin,
  wrap(adminController.listOrganizations),
);

router.patch(
  "/admin/organizations/:id/status",
  requireAdmin,
  validate({
    params: idParams,
    body: z.object({ isActive: z.boolean() }).strict(),
  }),
  wrap(adminController.setOrganizationStatus),
);

router.get("/admin/events", requireAdmin, wrap(adminController.listEvents));

router.patch(
  "/admin/events/:id/takedown",
  requireAdmin,
  validate({
    params: idParams,
    body: z.object({ reason: z.string().min(1) }).strict(),
  }),
  wrap(adminController.takeDownEvent),
);

export default router;
