import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { upload } from "../middleware/upload.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  eventCreate,
  eventPatch,
  eventListQuery,
  slugQuery,
  ticketInput,
  idParams,
} from "../validators/schemas.js";
import * as eventController from "../controllers/eventController.js";

const router = Router();

router.post(
  "/events",
  requireAuth,
  upload.fields([
    { name: "banner", maxCount: 1 },
    { name: "logo", maxCount: 1 },
  ]),
  validate({ body: eventCreate }),
  asyncHandler(eventController.createEvent),
);

router.get(
  "/events",
  requireAuth,
  validate({ query: eventListQuery }),
  asyncHandler(eventController.listEvents),
);
router.get(
  "/events/slug-available",
  requireAuth,
  validate({ query: slugQuery }),
  asyncHandler(eventController.slugAvailable),
);
router.get(
  "/events/:id",
  requireAuth,
  validate({ params: idParams }),
  asyncHandler(eventController.getEvent),
);
router.patch(
  "/events/:id",
  requireAuth,
  upload.fields([
    { name: "banner", maxCount: 1 },
    { name: "logo", maxCount: 1 },
  ]),
  validate({ params: idParams, body: eventPatch }),
  asyncHandler(eventController.updateEvent),
);
router.delete(
  "/events/:id",
  requireAuth,
  validate({ params: idParams }),
  asyncHandler(eventController.deleteEvent),
);

const statusActions = [
  ["publish", "publish"],
  ["unpublish", "unpublish"],
  ["close-registrations", "close"],
  ["reopen-registrations", "reopen"],
  ["cancel", "cancel"],
];
for (const [path, action] of statusActions) {
  router.patch(
    `/events/:id/${path}`,
    requireAuth,
    validate({ params: idParams }),
    asyncHandler((req, res) =>
      eventController.changeEventStatus(req, res, action),
    ),
  );
}

router.patch(
  "/events/:id/slug",
  requireAuth,
  validate({
    params: idParams,
    body: z.object({ slug: z.string().min(1).max(100) }).strict(),
  }),
  asyncHandler(eventController.updateSlug),
);
router.post(
  "/uploads",
  requireAuth,
  upload.single("image"),
  asyncHandler(eventController.uploadEventImage),
);

export default router;
