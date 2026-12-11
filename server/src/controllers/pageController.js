import { ApiError } from "../utils/ApiError.js";
import slugify from "slugify";
import { findOwnedEvent, buildPublicEventShape } from "./eventController.js";

export async function getPage(req, res) {
  const event = await findOwnedEvent(req);
  res.json({ success: true, data: event.page });
}

function stripMarkup(value) {
  if (typeof value === "string") return value.replace(/<[^>]*>/g, "");
  if (Array.isArray(value)) return value.map(stripMarkup);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, stripMarkup(item)]),
    );
  return value;
}

export async function replacePage(req, res) {
  const event = await findOwnedEvent(req);
  event.page = {
    ...req.body,
    headline: stripMarkup(req.body.headline),
    subheadline: stripMarkup(req.body.subheadline || ""),
    sections: req.body.sections.map((section, order) => ({
      ...section,
      id: stripMarkup(section.id),
      title: stripMarkup(section.title),
      content: stripMarkup(section.content),
      order,
    })),
  };
  await event.save();
  res.json({ success: true, data: event.page, message: "Page saved" });
}

export async function previewPage(req, res) {
  const event = await findOwnedEvent(req);
  res.json({ success: true, data: await buildPublicEventShape(event) });
}

export async function getForm(req, res) {
  const event = await findOwnedEvent(req);
  res.json({ success: true, data: event.formFields });
}

export async function replaceForm(req, res) {
  const fields = req.body.fields.map((field) => ({
    ...field,
    label: stripMarkup(field.label).trim(),
    placeholder: stripMarkup(field.placeholder || ""),
    options: field.options?.map((option) => stripMarkup(option)),
  }));
  if (fields.some((field) => !field.label)) {
    throw new ApiError(400, "VALIDATION_ERROR", "Field labels cannot be empty");
  }
  if (fields.length > 30)
    throw new ApiError(
      400,
      "TOO_MANY_FIELDS",
      "A form can contain at most 30 fields",
    );
  const used = new Set(["fullName", "email", "phone"]);
  for (const field of fields) {
    if (!field.key) {
      let base =
        slugify(field.label, { lower: true, strict: true }).replace(
          /-([a-z0-9])/g,
          (_match, char) => char.toUpperCase(),
        ) || "field";
      if (!/^[a-z]/i.test(base)) base = `field${base}`;
      let key = base;
      let suffix = 2;
      while (used.has(key)) key = `${base}${suffix++}`;
      field.key = key;
    }
    if (["fullName", "email"].includes(field.key)) field.required = true;
    used.add(field.key);
  }
  const keys = fields.map((field) => field.key);
  if (new Set(keys).size !== keys.length)
    throw new ApiError(400, "DUPLICATE_FIELD_KEY", "Field keys must be unique");
  for (const field of fields) {
    if (
      ["dropdown", "radio", "checkbox"].includes(field.type) &&
      !field.options?.length
    ) {
      throw new ApiError(
        400,
        "OPTIONS_REQUIRED",
        `${field.label} needs at least one option`,
      );
    }
    if (
      field.validation?.minLength != null &&
      field.validation?.maxLength != null &&
      field.validation.minLength > field.validation.maxLength
    ) {
      throw new ApiError(
        400,
        "INVALID_FIELD_RULE",
        `${field.label} has an invalid length range`,
      );
    }
    if (
      field.validation?.min != null &&
      field.validation?.max != null &&
      field.validation.min > field.validation.max
    ) {
      throw new ApiError(
        400,
        "INVALID_FIELD_RULE",
        `${field.label} has an invalid number range`,
      );
    }
  }

  const event = await findOwnedEvent(req);
  for (const key of ["fullName", "email", "phone"]) {
    const current = event.formFields.find((field) => field.key === key);
    const incoming = fields.find((field) => field.key === key);
    if (current && !incoming)
      fields.push({ ...current.toObject(), key: current.key });
    if (incoming && incoming.type !== current?.type)
      throw new ApiError(
        400,
        "SYSTEM_FIELD_LOCKED",
        `${key} is a locked system field`,
      );
  }
  event.formFields = fields.map((field, order) => ({
    ...field,
    isSystem: ["fullName", "email", "phone"].includes(field.key),
    order,
  }));
  await event.save();
  res.json({ success: true, data: event.formFields, message: "Form saved" });
}
