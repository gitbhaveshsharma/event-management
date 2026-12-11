import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { idParams } from "../validators/schemas.js";
import { pageInput, formInput } from "../validators/pageSchemas.js";
import * as pageController from "../controllers/pageController.js";

const router = Router();
router.get(
  "/events/:id/page",
  requireAuth,
  validate({ params: idParams }),
  asyncHandler(pageController.getPage),
);
router.put(
  "/events/:id/page",
  requireAuth,
  validate({ params: idParams, body: pageInput }),
  asyncHandler(pageController.replacePage),
);
router.get(
  "/events/:id/preview",
  requireAuth,
  validate({ params: idParams }),
  asyncHandler(pageController.previewPage),
);
router.get(
  "/events/:id/form",
  requireAuth,
  validate({ params: idParams }),
  asyncHandler(pageController.getForm),
);
router.put(
  "/events/:id/form",
  requireAuth,
  validate({ params: idParams, body: formInput }),
  asyncHandler(pageController.replaceForm),
);

export default router;
