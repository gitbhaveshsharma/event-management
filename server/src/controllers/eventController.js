import Event from "../models/Event.js";
import TicketCategory from "../models/TicketCategory.js";
import { ApiError } from "../utils/ApiError.js";
import Registration from "../models/Registration.js";
import { uniqueSlug, toSlug } from "../utils/slug.js";
import { uploadImage } from "../services/uploadService.js";

const plainText = (value) =>
  typeof value === "string" ? value.replace(/<[^>]*>/g, "") : value;

export const defaultPageSections = [
  {
    type: "about",
    title: "About the Event",
    content: { body: "", highlights: [] },
  },
  { type: "schedule", title: "Event Schedule", content: { items: [] } },
  { type: "speakers", title: "Speakers", content: { items: [] } },
  { type: "sponsors", title: "Sponsors", content: { items: [] } },
  {
    type: "venue",
    title: "Venue Details",
    content: { address: "", mapUrl: "", notes: "" },
  },
  { type: "faqs", title: "FAQs", content: { items: [] } },
  {
    type: "contact",
    title: "Contact Information",
    content: { email: "", phone: "", website: "" },
  },
].map((section, order) => ({
  ...section,
  id: section.type,
  enabled: true,
  order,
}));

export function defaultFormFields() {
  return [
    {
      key: "fullName",
      label: "Full name",
      type: "text",
      required: true,
      options: [],
      order: 0,
      isSystem: true,
    },
    {
      key: "email",
      label: "Email",
      type: "email",
      required: true,
      options: [],
      order: 1,
      isSystem: true,
    },
    {
      key: "phone",
      label: "Phone",
      type: "phone",
      required: false,
      options: [],
      order: 2,
      isSystem: true,
    },
  ];
}

export async function findOwnedEvent(req) {
  const event = await Event.findOne({ _id: req.params.id, orgId: req.org._id });
  if (!event) throw new ApiError(404, "EVENT_NOT_FOUND", "Event was not found");
  return event;
}

export async function buildPublicEventShape(event) {
  const tickets = await TicketCategory.find({ eventId: event._id }).lean();
  const ticketRemaining = tickets.reduce(
    (sum, ticket) => sum + Math.max(0, ticket.quantity - ticket.soldCount),
    0,
  );
  const totalRemaining =
    event.maxRegistrations == null
      ? ticketRemaining
      : Math.min(
          ticketRemaining,
          Math.max(0, event.maxRegistrations - event.totalRegistered),
        );
  const now = new Date();
  let registrationClosedReason = null;
  if (event.registrationsClosed)
    registrationClosedReason = "closed_by_organizer";
  else if (event.registrationStart && now < event.registrationStart)
    registrationClosedReason = "not_started";
  else if (event.registrationEnd && now > event.registrationEnd)
    registrationClosedReason = "ended";
  else if (!totalRemaining) registrationClosedReason = "sold_out";

  return {
    event: {
      id: event._id,
      title: event.title,
      slug: event.slug,
      description: event.description,
      category: event.category,
      date: event.date,
      startTime: event.startTime,
      endTime: event.endTime,
      mode: event.mode,
      venue: event.venue,
      onlineLink: event.onlineLink,
      bannerUrl: event.bannerUrl,
      logoUrl: event.logoUrl,
      organizerName: event.organizerName,
      contactEmail: event.contactEmail,
      contactPhone: event.contactPhone,
      status: event.status,
    },
    page: event.page,
    formFields: event.formFields.map(
      ({
        key,
        label,
        type,
        required,
        placeholder,
        options,
        validation,
        order,
      }) => ({
        key,
        label,
        type,
        required,
        placeholder,
        options,
        validation,
        order,
      }),
    ),
    tickets: tickets.map((ticket) => ({
      id: ticket._id,
      name: ticket.name,
      description: ticket.description,
      remaining: Math.max(0, ticket.quantity - ticket.soldCount),
    })),
    totalRemaining,
    registrationOpen: !registrationClosedReason && event.status === "published",
    registrationClosedReason,
  };
}

export function publicRegistrationDetails(registration) {
  return {
    id: registration.registrationId,
    name: registration.name,
    eventTitle: registration.eventId.title,
    eventDate: registration.eventId.date,
    venue:
      registration.eventId.mode === "online"
        ? registration.eventId.onlineLink
        : registration.eventId.venue,
    ticket: registration.ticketCategoryId.name,
  };
}

export async function createEvent(req, res) {
  const input = { ...req.body };
  input.title = plainText(input.title).trim();
  if (!input.title)
    throw new ApiError(400, "VALIDATION_ERROR", "Event title cannot be empty");
  input.description = plainText(input.description);
  const slug = await uniqueSlug(input.title);
  const bannerUrl = await uploadImage(req.files?.banner?.[0]);
  const logoUrl = await uploadImage(req.files?.logo?.[0]);
  const event = await Event.create({
    ...input,
    orgId: req.org._id,
    slug,
    bannerUrl,
    logoUrl,
    status: "draft",
    page: {
      template: "classic",
      headline: input.title,
      subheadline: "",
      heroImageSource: "event-banner",
      theme: {
        primaryColor: "#2563eb",
        backgroundColor: "#ffffff",
        textColor: "#111827",
        fontFamily: "Inter",
      },
      sections: defaultPageSections.map((section) =>
        section.type === "about"
          ? {
              ...section,
              content: { ...section.content, body: input.description || "" },
            }
          : section,
      ),
    },
    formFields: defaultFormFields(),
  });
  res
    .status(201)
    .json({ success: true, data: event, message: "Event created" });
}

export async function listEvents(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const filter = { orgId: req.org._id };
  const today = new Date(
    `${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`,
  );
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q) {
    const escaped = req.query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.title = { $regex: escaped, $options: "i" };
  }
  if (req.query.timeframe === "upcoming") filter.date = { $gte: today };
  if (req.query.timeframe === "past") filter.date = { $lt: today };
  const [items, total] = await Promise.all([
    Event.find(filter)
      .sort({ date: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Event.countDocuments(filter),
  ]);
  res.json({
    success: true,
    data: {
      items,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    },
  });
}

export async function slugAvailable(req, res) {
  res.json({
    success: true,
    data: {
      available: !(await Event.exists({ slug: toSlug(req.query.slug) })),
    },
  });
}

export async function getEvent(req, res) {
  res.json({ success: true, data: await findOwnedEvent(req) });
}

export async function updateEvent(req, res) {
  const event = await findOwnedEvent(req);
  const update = { ...req.body };
  delete update.orgId;
  delete update.slug;
  delete update.status;
  delete update.totalRegistered;
  for (const field of [
    "title",
    "description",
    "category",
    "venue",
    "organizerName",
  ]) {
    if (typeof update[field] === "string")
      update[field] = plainText(update[field]);
  }
  if (typeof update.title === "string") {
    update.title = update.title.trim();
    if (!update.title)
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Event title cannot be empty",
      );
  }
  if (req.files?.banner?.[0])
    update.bannerUrl = await uploadImage(req.files.banner[0]);
  if (req.files?.logo?.[0])
    update.logoUrl = await uploadImage(req.files.logo[0]);
  const start = update.registrationStart ?? event.registrationStart;
  const end = update.registrationEnd ?? event.registrationEnd;
  if (start && end && new Date(end) <= new Date(start))
    throw new ApiError(
      400,
      "INVALID_REGISTRATION_WINDOW",
      "registrationEnd must be after registrationStart",
    );
  if (update.maxRegistrations != null) {
    if (Number(update.maxRegistrations) < event.totalRegistered)
      throw new ApiError(
        422,
        "CAPACITY_BELOW_SOLD",
        "Maximum registrations cannot be below registrations already completed",
      );
    const [totals] = await TicketCategory.aggregate([
      { $match: { eventId: event._id } },
      { $group: { _id: null, quantity: { $sum: "$quantity" } } },
    ]);
    if ((totals?.quantity || 0) > Number(update.maxRegistrations))
      throw new ApiError(
        422,
        "CAPACITY_EXCEEDED",
        "Maximum registrations cannot be below the sum of ticket quantities",
      );
  }
  Object.assign(event, update);
  await event.save();
  res.json({ success: true, data: event, message: "Event updated" });
}

export async function deleteEvent(req, res) {
  const event = await findOwnedEvent(req);
  await Promise.all([
    TicketCategory.deleteMany({ eventId: event._id }),
    Registration.deleteMany({ eventId: event._id }),
    event.deleteOne(),
  ]);
  res.json({ success: true, data: null, message: "Event deleted" });
}

export async function changeEventStatus(req, res, action) {
  const event = await findOwnedEvent(req);
  if (action === "publish") {
    if (event.status === "cancelled")
      throw new ApiError(
        409,
        "EVENT_CANCELLED",
        "This event was cancelled by platform support and cannot be published. Create a new event if it needs to be published again.",
      );
    const missing = [];
    if (!(await TicketCategory.exists({ eventId: event._id })))
      missing.push("ticket category");
    if (!event.date) missing.push("valid event date");
    if (missing.length)
      throw new ApiError(
        422,
        "PUBLISH_REQUIREMENTS",
        `Cannot publish: missing ${missing.join(", ")}`,
        missing.map((field) => ({
          field,
          message: "Required before publishing",
        })),
      );
    event.status = "published";
  }
  if (action === "unpublish" && event.status !== "cancelled")
    event.status = "draft";
  if (action === "close") event.registrationsClosed = true;
  if (action === "reopen") event.registrationsClosed = false;
  if (action === "cancel") event.status = "cancelled";
  await event.save();
  res.json({ success: true, data: event, message: `Event ${action} updated` });
}

export async function updateSlug(req, res) {
  const event = await findOwnedEvent(req);
  const slug = toSlug(req.body.slug);
  if (!slug)
    throw new ApiError(
      400,
      "INVALID_SLUG",
      "Slug must contain letters or numbers",
    );
  if (await Event.exists({ slug, _id: { $ne: event._id } }))
    throw new ApiError(409, "SLUG_IN_USE", "That event URL is already in use");
  event.slug = slug;
  await event.save();
  res.json({ success: true, data: { slug } });
}

export async function uploadEventImage(req, res) {
  if (!req.file)
    throw new ApiError(400, "FILE_REQUIRED", "An image file is required");
  res.json({ success: true, data: { url: await uploadImage(req.file) } });
}
