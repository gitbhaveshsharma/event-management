import Registration from "../models/Registration.js";
import TicketCategory from "../models/TicketCategory.js";
export async function eventStats(event) {
  const tickets = await TicketCategory.find({ eventId: event._id }).lean();
  const overTime = await Registration.aggregate([
    { $match: { eventId: event._id } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);
  const ticketRemaining = tickets.reduce(
    (sum, ticket) => sum + Math.max(0, ticket.quantity - ticket.soldCount),
    0,
  );
  const eventRemaining =
    event.maxRegistrations == null
      ? ticketRemaining
      : Math.max(0, event.maxRegistrations - event.totalRegistered);
  const seatsRemaining = Math.min(ticketRemaining, eventRemaining);
  return {
    totalRegistrations: event.totalRegistered,
    perCategory: tickets.map((ticket) => ({
      id: ticket._id,
      name: ticket.name,
      quantity: ticket.quantity,
      sold: ticket.soldCount,
      remaining: Math.max(0, ticket.quantity - ticket.soldCount),
    })),
    seatsRemaining,
    overTime,
  };
}
