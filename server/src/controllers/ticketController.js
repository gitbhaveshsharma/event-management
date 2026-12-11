import TicketCategory from "../models/TicketCategory.js";
import Registration from "../models/Registration.js";
import { ApiError } from "../utils/ApiError.js";
import { findOwnedEvent } from "./eventController.js";

export async function list(req, res) {
  await findOwnedEvent(req);
  const tickets = await TicketCategory.find({ eventId: req.params.id });
  res.json({ success: true, data: tickets });
}

export async function create(req, res) {
  const event = await findOwnedEvent(req);
  const [totals] = await TicketCategory.aggregate([
    { $match: { eventId: event._id } },
    { $group: { _id: null, quantity: { $sum: "$quantity" } } },
  ]);
  if (
    event.maxRegistrations != null &&
    (totals?.quantity || 0) + req.body.quantity > event.maxRegistrations
  ) {
    throw new ApiError(
      422,
      "CAPACITY_EXCEEDED",
      "Ticket quantities exceed event capacity",
    );
  }
  const ticket = await TicketCategory.create({
    ...req.body,
    eventId: event._id,
  });
  res
    .status(201)
    .json({ success: true, data: ticket, message: "Ticket category created" });
}

export async function update(req, res) {
  const event = await findOwnedEvent(req);
  const ticket = await TicketCategory.findOne({
    _id: req.params.ticketId,
    eventId: event._id,
  });
  if (!ticket)
    throw new ApiError(
      404,
      "TICKET_NOT_FOUND",
      "Ticket category was not found",
    );
  if (req.body.quantity < ticket.soldCount)
    throw new ApiError(
      422,
      "QUANTITY_BELOW_SOLD",
      "Quantity cannot be lower than tickets already sold",
    );
  const [totals] = await TicketCategory.aggregate([
    { $match: { eventId: event._id, _id: { $ne: ticket._id } } },
    { $group: { _id: null, quantity: { $sum: "$quantity" } } },
  ]);
  if (
    event.maxRegistrations != null &&
    (totals?.quantity || 0) + req.body.quantity > event.maxRegistrations
  ) {
    throw new ApiError(
      422,
      "CAPACITY_EXCEEDED",
      "Ticket quantities exceed event capacity",
    );
  }
  Object.assign(ticket, req.body);
  await ticket.save();
  res.json({ success: true, data: ticket });
}

export async function remove(req, res) {
  const event = await findOwnedEvent(req);
  const ticket = await TicketCategory.findOne({
    _id: req.params.ticketId,
    eventId: event._id,
  });
  if (!ticket)
    throw new ApiError(
      404,
      "TICKET_NOT_FOUND",
      "Ticket category was not found",
    );
  if (
    ticket.soldCount ||
    (await Registration.exists({ ticketCategoryId: ticket._id }))
  ) {
    throw new ApiError(
      409,
      "TICKET_HAS_REGISTRATIONS",
      "Cannot delete a ticket category with registrations",
    );
  }
  await ticket.deleteOne();
  res.json({ success: true, data: null, message: "Ticket category deleted" });
}
