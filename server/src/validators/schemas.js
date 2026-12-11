import { z } from "zod";
export const objectBody = z.object({}).passthrough();
export const authRegister = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(1),
  password: z.string().min(8),
  description: z.string().optional(),
});
export const authLogin = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export const eventCreate = z
  .object({
    title: z.string().min(1),
    description: z.string().optional(),
    category: z.string().optional(),
    date: z.coerce.date().optional(),
    startTime: z.string().optional(),
    endTime: z.string().optional(),
    mode: z.enum(["online", "offline"]).optional(),
    venue: z.string().optional(),
    onlineLink: z.string().url().optional(),
    organizerName: z.string().optional(),
    contactEmail: z.string().email().optional(),
    contactPhone: z.string().optional(),
    maxRegistrations: z.coerce.number().int().nonnegative().optional(),
    registrationStart: z.coerce.date().optional(),
    registrationEnd: z.coerce.date().optional(),
  })
  .strict()
  .refine(
    (input) =>
      !input.registrationStart ||
      !input.registrationEnd ||
      input.registrationEnd > input.registrationStart,
    {
      path: ["registrationEnd"],
      message: "registrationEnd must be after registrationStart",
    },
  );
export const eventPatch = z
  .object({
    title: z.string().min(1).optional(),
    description: z.string().optional(),
    category: z.string().optional(),
    date: z.coerce.date().optional(),
    startTime: z.string().optional(),
    endTime: z.string().optional(),
    mode: z.enum(["online", "offline"]).optional(),
    venue: z.string().optional(),
    onlineLink: z.string().url().optional(),
    organizerName: z.string().optional(),
    contactEmail: z.string().email().optional(),
    contactPhone: z.string().optional(),
    maxRegistrations: z.coerce
      .number()
      .int()
      .nonnegative()
      .nullable()
      .optional(),
    registrationStart: z.coerce.date().nullable().optional(),
    registrationEnd: z.coerce.date().nullable().optional(),
    gallery: z.array(z.string().url()).optional(),
    promoVideoUrl: z.string().url().optional(),
  })
  .strict()
  .refine(
    (input) =>
      !input.registrationStart ||
      !input.registrationEnd ||
      input.registrationEnd > input.registrationStart,
    {
      path: ["registrationEnd"],
      message: "registrationEnd must be after registrationStart",
    },
  );
export const eventListQuery = z
  .object({
    status: z.enum(["draft", "published", "cancelled"]).optional(),
    timeframe: z.enum(["upcoming", "past"]).optional(),
    q: z.string().max(100).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  })
  .strict();
export const publicEventListQuery = z
  .object({
    q: z.string().trim().max(100).optional(),
    category: z.string().trim().max(80).optional(),
    mode: z.enum(["online", "offline"]).optional(),
    timeframe: z.enum(["upcoming", "past"]).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(48).default(12),
  })
  .strict();
export const slugQuery = z
  .object({ slug: z.string().min(1).max(100) })
  .strict();
export const publicSlugParams = z
  .object({
    slug: z
      .string()
      .min(1)
      .max(100)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  })
  .strict();
export const registrationIdParams = z
  .object({ registrationId: z.string().regex(/^REG-[A-HJ-NP-Z2-9]{8}$/) })
  .strict();
export const participantsQuery = z
  .object({
    q: z.string().max(100).optional(),
    ticketId: z
      .string()
      .regex(/^[a-f\d]{24}$/i)
      .optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    sort: z.enum(["newest", "oldest"]).default("newest"),
  })
  .strict()
  .refine((query) => !query.from || !query.to || query.from <= query.to, {
    path: ["to"],
    message: "to must be on or after from",
  });
export const ticketInput = z
  .object({
    name: z.string().min(1),
    description: z.string().optional(),
    quantity: z.coerce.number().int().nonnegative(),
  })
  .strict();
export const idParams = z
  .object({ id: z.string().regex(/^[a-f\d]{24}$/i) })
  .passthrough();
