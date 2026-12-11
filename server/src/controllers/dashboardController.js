import Event from "../models/Event.js";
import Registration from "../models/Registration.js";

export async function getDashboard(req, res) {
  const events = await Event.find({ orgId: req.org._id })
    .sort({ date: 1 })
    .lean();
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const isTodayOrLater = (date) => date && date.toISOString().slice(0, 10) >= today;
  const activeEvents = events.filter(
    (event) =>
      event.status === "published" &&
      !event.registrationsClosed &&
      (!event.date || isTodayOrLater(event.date)),
  ).length;
  const upcomingEvents = events
    .filter((event) => isTodayOrLater(event.date))
    .slice(0, 5);
  const pastEvents = events
    .filter((event) => event.date && !isTodayOrLater(event.date))
    .slice(-5)
    .reverse();
  const eventIds = events.map((event) => event._id);
  const recent = await Registration.find({ eventId: { $in: eventIds } })
    .sort({ createdAt: -1 })
    .limit(10)
    .populate("eventId", "title")
    .lean();
  res.json({
    success: true,
    data: {
      totalEvents: events.length,
      activeEvents,
      totalRegistrations: events.reduce(
        (total, event) => total + event.totalRegistered,
        0,
      ),
      upcomingEvents,
      pastEvents,
      recentRegistrations: recent.map((item) => ({
        registrationId: item.registrationId,
        name: item.name,
        email: item.email,
        createdAt: item.createdAt,
        eventTitle: item.eventId?.title,
      })),
    },
  });
}
