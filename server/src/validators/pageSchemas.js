import { z } from "zod";

const text = z.string();
const section = z.discriminatedUnion("type", [
  z.object({
    id: text,
    type: z.literal("about"),
    title: text,
    enabled: z.boolean(),
    content: z.object({ body: text, highlights: z.array(text) }),
  }),
  z.object({
    id: text,
    type: z.literal("schedule"),
    title: text,
    enabled: z.boolean(),
    content: z.object({
      items: z.array(z.object({ time: text, title: text, description: text })),
    }),
  }),
  z.object({
    id: text,
    type: z.literal("speakers"),
    title: text,
    enabled: z.boolean(),
    content: z.object({
      items: z.array(
        z.object({
          name: text,
          role: text,
          bio: text,
          photoUrl: text.optional(),
        }),
      ),
    }),
  }),
  z.object({
    id: text,
    type: z.literal("sponsors"),
    title: text,
    enabled: z.boolean(),
    content: z.object({
      items: z.array(
        z.object({
          name: text,
          logoUrl: text.optional(),
          websiteUrl: text.optional(),
        }),
      ),
    }),
  }),
  z.object({
    id: text,
    type: z.literal("venue"),
    title: text,
    enabled: z.boolean(),
    content: z.object({
      address: text,
      mapUrl: text.optional(),
      notes: text.optional(),
    }),
  }),
  z.object({
    id: text,
    type: z.literal("faqs"),
    title: text,
    enabled: z.boolean(),
    content: z.object({
      items: z.array(z.object({ question: text, answer: text })),
    }),
  }),
  z.object({
    id: text,
    type: z.literal("contact"),
    title: text,
    enabled: z.boolean(),
    content: z.object({
      email: text.optional(),
      phone: text.optional(),
      website: text.optional(),
    }),
  }),
]);

export const pageInput = z
  .object({
    template: z
      .enum(["classic", "modern", "editorial", "immersive"])
      .default("classic"),
    headline: text,
    subheadline: text.optional(),
    textAlignment: z.enum(["left", "center", "right"]).optional(),
    heroPadding: z.enum(["compact", "comfortable", "spacious"]).optional(),
    heroImageSource: z.enum(["event-banner", "custom", "none"]).optional(),
    heroImageUrl: text.optional(),
    theme: z.object({
      primaryColor: text,
      backgroundColor: text,
      textColor: text,
      fontFamily: z.enum([
        "Inter",
        "Arial",
        "Roboto",
        "Lato",
        "Georgia",
        "Merriweather",
      ]),
    }),
    sections: z.array(section).max(30),
  })
  .strict();

export const formFieldInput = z
  .object({
    key: z
      .string()
      .regex(/^[a-zA-Z][a-zA-Z0-9_]*$/)
      .optional(),
    label: z.string().min(1),
    type: z.enum([
      "text",
      "textarea",
      "email",
      "phone",
      "number",
      "dropdown",
      "radio",
      "checkbox",
      "date",
    ]),
    required: z.boolean(),
    placeholder: z.string().optional(),
    options: z.array(z.string()).optional(),
    validation: z
      .object({
        minLength: z.number().int().nonnegative().optional(),
        maxLength: z.number().int().positive().optional(),
        min: z.number().optional(),
        max: z.number().optional(),
      })
      .optional(),
  })
  .strict();

export const formInput = z.object({ fields: z.array(formFieldInput) }).strict();
