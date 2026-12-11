import QRCode from "qrcode";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import { registerForEvent } from "../services/registrationService.js";
import { ApiError } from "../utils/ApiError.js";
import {
  buildPublicEventShape,
  publicRegistrationDetails,
} from "./eventController.js";

export async function listPublicEvents(req, res) {
  const { q, category, mode, timeframe, page, limit } = req.query;
  const filter = { status: "published" };
  if (category) filter.category = category;
  if (mode) filter.mode = mode;
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { title: { $regex: escaped, $options: "i" } },
      { description: { $regex: escaped, $options: "i" } },
      { category: { $regex: escaped, $options: "i" } },
      { venue: { $regex: escaped, $options: "i" } },
    ];
  }
  if (timeframe) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    filter.date = timeframe === "upcoming" ? { $gte: today } : { $lt: today };
  }

  const [items, total, categories] = await Promise.all([
    Event.find(filter)
      .select(
        "title slug description category date startTime endTime mode venue onlineLink bannerUrl logoUrl totalRegistered",
      )
      .sort({ date: timeframe === "past" ? -1 : 1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Event.countDocuments(filter),
    Event.distinct("category", { status: "published", category: { $nin: [null, ""] } }),
  ]);

  res.json({
    success: true,
    data: {
      items,
      categories: categories.sort((a, b) => a.localeCompare(b)),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
}

export async function getPublicEvent(req, res) {
  const event = await Event.findOne({
    slug: req.params.slug,
    status: "published",
  });
  if (!event)
    throw new ApiError(404, "EVENT_NOT_FOUND", "Published event was not found");
  res.json({ success: true, data: await buildPublicEventShape(event) });
}

export async function registerParticipant(req, res) {
  const result = await registerForEvent(req.params.slug, req.body);
  res
    .status(201)
    .json({ success: true, data: result, message: "Registration successful" });
}

export async function getConfirmation(req, res) {
  const registration = await Registration.findOne({
    registrationId: req.params.registrationId,
  })
    .populate("eventId")
    .populate("ticketCategoryId");
  if (!registration)
    throw new ApiError(
      404,
      "REGISTRATION_NOT_FOUND",
      "Registration was not found",
    );
  res.json({ success: true, data: publicRegistrationDetails(registration) });
}

export async function getRegistrationQr(req, res) {
  const exists = await Registration.exists({
    registrationId: req.params.registrationId,
  });
  if (!exists)
    throw new ApiError(
      404,
      "REGISTRATION_NOT_FOUND",
      "Registration was not found",
    );
  res
    .type("png")
    .set(
      "Content-Disposition",
      `inline; filename=${req.params.registrationId}.png`,
    );
  res.send(await QRCode.toBuffer(req.params.registrationId));
}
