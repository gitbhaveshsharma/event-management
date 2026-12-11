import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { idParams, participantsQuery } from "../validators/schemas.js";
import * as participantController from "../controllers/participantController.js";

const router = Router();
const registrationParams = z
  .object({
    id: z.string().regex(/^[a-f\d]{24}$/i),
    registrationId: z.string().min(1),
  })
  .strict();
const listValidation = { params: idParams, query: participantsQuery };

router.get(
  "/events/:id/stats",
  requireAuth,
  validate({ params: idParams }),
  asyncHandler(participantController.getStats),
);
router.get(
  "/events/:id/participants",
  requireAuth,
  validate(listValidation),
  asyncHandler(participantController.listParticipants),
);
router.get(
  "/events/:id/participants/export",
  requireAuth,
  validate(listValidation),
  asyncHandler(participantController.exportParticipants),
);
router.get(
  "/events/:id/participants/:registrationId",
  requireAuth,
  validate({ params: registrationParams }),
  asyncHandler(participantController.getParticipant),
);
router.post(
  "/events/:id/participants/:registrationId/resend-email",
  requireAuth,
  validate({ params: registrationParams }),
  asyncHandler(participantController.resendParticipantEmail),
);

export default router;
