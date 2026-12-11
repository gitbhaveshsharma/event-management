import slugify from "slugify";
import Event from "../models/Event.js";
export const toSlug = (value) => slugify(value, { lower: true, strict: true, trim: true });
export async function uniqueSlug(value, excludeId) {
  const base = toSlug(value) || "event"; let candidate = base; let suffix = 1;
  while (await Event.exists({ slug: candidate, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) candidate = `${base}-${suffix++}`;
  return candidate;
}
