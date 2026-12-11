import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  publicLimiter,
  registrationLimiter,
} from "../middleware/rateLimiters.js";
import { validate } from "../middleware/validate.js";
import {
  publicSlugParams,
  publicEventListQuery,
  registrationIdParams,
} from "../validators/schemas.js";
import { wrap } from "../controllers/routeControllerUtils.js";
import {
  listPublicEvents,
  getPublicEvent,
  registerParticipant,
  getConfirmation,
  getRegistrationQr,
} from "../controllers/publicController.js";

const router = Router();

router.get(
  "/public/events",
  publicLimiter,
  validate({ query: publicEventListQuery }),
  wrap(listPublicEvents),
);

router.get(
  "/public/events/:slug",
  publicLimiter,
  validate({ params: publicSlugParams }),
  wrap(getPublicEvent),
);

router.post(
  "/public/events/:slug/register",
  registrationLimiter,
  validate({
    params: publicSlugParams,
    body: z
      .object({
        ticketCategoryId: z.string().regex(/^[a-f\d]{24}$/i),
        answers: z.record(z.string(), z.unknown()),
      })
      .strict(),
  }),
  wrap(registerParticipant),
);

router.get(
  "/public/registrations/:registrationId",
  publicLimiter,
  validate({ params: registrationIdParams }),
  wrap(getConfirmation),
);

router.get(
  "/public/registrations/:registrationId/qr",
  publicLimiter,
  validate({ params: registrationIdParams }),
  wrap(getRegistrationQr),
);

export default router;
