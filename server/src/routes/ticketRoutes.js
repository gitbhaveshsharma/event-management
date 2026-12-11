import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { idParams, ticketInput } from "../validators/schemas.js";
import * as ticketController from "../controllers/ticketController.js";

const router = Router();
const ticketParams = z
  .object({
    id: z.string().regex(/^[a-f\d]{24}$/i),
    ticketId: z.string().regex(/^[a-f\d]{24}$/i),
  })
  .strict();

router.get(
  "/events/:id/tickets",
  requireAuth,
  validate({ params: idParams }),
  asyncHandler(ticketController.list),
);
router.post(
  "/events/:id/tickets",
  requireAuth,
  validate({ params: idParams, body: ticketInput }),
  asyncHandler(ticketController.create),
);
router.patch(
  "/events/:id/tickets/:ticketId",
  requireAuth,
  validate({ params: ticketParams, body: ticketInput }),
  asyncHandler(ticketController.update),
);
router.delete(
  "/events/:id/tickets/:ticketId",
  requireAuth,
  validate({ params: ticketParams }),
  asyncHandler(ticketController.remove),
);

export default router;
