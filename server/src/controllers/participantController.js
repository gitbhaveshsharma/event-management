import Registration from "../models/Registration.js";
import TicketCategory from "../models/TicketCategory.js";
import { ApiError } from "../utils/ApiError.js";
import { eventStats } from "../services/statsService.js";
import { sendConfirmation } from "../services/emailService.js";
import { findOwnedEvent } from "./eventController.js";

function participantFilter(eventId, query) {
  const filter = { eventId };
  if (query.ticketId) filter.ticketCategoryId = query.ticketId;
  if (query.from || query.to)
    filter.createdAt = {
      ...(query.from ? { $gte: query.from } : {}),
      ...(query.to ? { $lte: query.to } : {}),
    };
  if (query.q) {
    const escaped = query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const term = new RegExp(escaped, "i");
    filter.$or = [{ name: term }, { email: term }, { phone: term }];
  }
  return filter;
}

export async function getStats(req, res) {
  const event = await findOwnedEvent(req);
  res.json({ success: true, data: await eventStats(event) });
}

export async function listParticipants(req, res) {
  const event = await findOwnedEvent(req);
  const { page, limit, sort = "newest" } = req.query;
  const filter = participantFilter(event._id, req.query);
  const [items, total] = await Promise.all([
    Registration.find(filter)
      .sort({ createdAt: sort === "oldest" ? 1 : -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("ticketCategoryId", "name"),
    Registration.countDocuments(filter),
  ]);
  res.json({
    success: true,
    data: {
      items,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    },
  });
}

export async function exportParticipants(req, res) {
  const event = await findOwnedEvent(req);
  const registrations = await Registration.find(
    participantFilter(event._id, req.query),
  )
    .sort({ createdAt: req.query.sort === "oldest" ? 1 : -1 })
    .populate("ticketCategoryId", "name")
    .lean();
  const fieldLabels = event.formFields.map((field) => field.label);
  const columns = [
    "registrationId",
    "name",
    "email",
    "phone",
    "ticket",
    "registeredAt",
    ...fieldLabels,
  ];
  const quote = (value) => {
    let cell = String(value ?? "");
    if (/^[\t\r ]*[=+\-@]/.test(cell)) cell = `'${cell}`;
    return `"${cell.replace(/"/g, '""')}"`;
  };
  const rows = registrations.map((registration) => {
    const answers = Object.fromEntries(
      registration.answers.map((answer) => [answer.label, answer.value]),
    );
    return [
      registration.registrationId,
      registration.name,
      registration.email,
      registration.phone,
      registration.ticketCategoryId?.name,
      registration.createdAt?.toISOString(),
      ...fieldLabels.map((label) => answers[label]),
    ]
      .map(quote)
      .join(",");
  });
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename=${event.slug}-participants.csv`,
  );
  res.send([columns.map(quote).join(","), ...rows].join("\r\n"));
}

export async function getParticipant(req, res) {
  const event = await findOwnedEvent(req);
  const registration = await Registration.findOne({
    eventId: event._id,
    registrationId: req.params.registrationId,
  }).populate("ticketCategoryId", "name");
  if (!registration)
    throw new ApiError(
      404,
      "REGISTRATION_NOT_FOUND",
      "Registration was not found",
    );
  res.json({ success: true, data: registration });
}

export async function resendParticipantEmail(req, res) {
  const event = await findOwnedEvent(req);
  const registration = await Registration.findOne({
    eventId: event._id,
    registrationId: req.params.registrationId,
  });
  if (!registration)
    throw new ApiError(
      404,
      "REGISTRATION_NOT_FOUND",
      "Registration was not found",
    );
  const ticket = await TicketCategory.findById(registration.ticketCategoryId);
  void sendConfirmation(registration, event, ticket);
  res.json({
    success: true,
    data: { emailStatus: "pending" },
    message: "Confirmation email queued",
  });
}
