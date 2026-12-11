import { z } from "zod";
import Event from "../models/Event.js";
import TicketCategory from "../models/TicketCategory.js";
import Registration from "../models/Registration.js";
import { ApiError } from "../utils/ApiError.js";
import { generateRegistrationId } from "../utils/generateRegistrationId.js";
import { sendConfirmation } from "./emailService.js";

function buildAnswerSchema(fields) {
  const shape = {};
  for (const field of fields) {
    let rule = z.any();
    if (field.type === "email") rule = z.string().email();
    if (field.type === "phone")
      rule = z
        .string()
        .regex(/^\+?[0-9()\s-]{7,20}$/)
        .refine(
          (value) =>
            value.replace(/\D/g, "").length >= 7 &&
            value.replace(/\D/g, "").length <= 15,
          "Phone must contain 7 to 15 digits",
        );
    if (["text", "textarea"].includes(field.type)) {
      rule = z.string();
      if (field.validation?.minLength != null)
        rule = rule.min(field.validation.minLength);
      if (field.validation?.maxLength != null)
        rule = rule.max(field.validation.maxLength);
    }
    if (field.type === "number") {
      rule = z.coerce.number();
      if (field.validation?.min != null) rule = rule.min(field.validation.min);
      if (field.validation?.max != null) rule = rule.max(field.validation.max);
    }
    if (field.type === "date") rule = z.string().date();
    if (["dropdown", "radio"].includes(field.type))
      rule = z.enum(field.options);
    if (field.type === "checkbox")
      rule = z
        .array(z.string())
        .refine(
          (items) => items.every((item) => field.options.includes(item)),
          "Contains an invalid option",
        );
    if (!field.required) {
      rule = z.preprocess(
        (value) => (value === "" ? undefined : value),
        rule.optional(),
      );
    }
    shape[field.key] = rule;
  }
  return z.object(shape).strict();
}

export async function registerForEvent(slug, body) {
  const event = await Event.findOne({ slug });
  if (!event || event.status !== "published")
    throw new ApiError(404, "EVENT_NOT_FOUND", "Published event was not found");
  const now = new Date();
  if (event.registrationsClosed)
    throw new ApiError(
      409,
      "REGISTRATION_CLOSED",
      "Registrations are closed by the organizer",
    );
  if (event.registrationStart && now < event.registrationStart)
    throw new ApiError(
      409,
      "REGISTRATION_NOT_STARTED",
      "Registration has not started",
    );
  if (event.registrationEnd && now > event.registrationEnd)
    throw new ApiError(409, "REGISTRATION_ENDED", "Registration has ended");
  const parsed = buildAnswerSchema(event.formFields).safeParse(body.answers);
  if (!parsed.success)
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "Registration answers are invalid",
      parsed.error.issues.map((item) => ({
        field: item.path.join("."),
        message: item.message,
      })),
    );
  const ticket = await TicketCategory.findOne({
    _id: body.ticketCategoryId,
    eventId: event._id,
  });
  if (!ticket)
    throw new ApiError(
      404,
      "TICKET_NOT_FOUND",
      "Ticket category was not found",
    );
  let capacityReserved = false;
  let ticketReserved = false;
  try {
    if (event.maxRegistrations != null) {
      const reserved = await Event.findOneAndUpdate(
        { _id: event._id, totalRegistered: { $lt: event.maxRegistrations } },
        { $inc: { totalRegistered: 1 } },
      );
      if (!reserved)
        throw new ApiError(409, "SOLD_OUT", "Event capacity has been reached");
      capacityReserved = true;
    } else {
      await Event.updateOne(
        { _id: event._id },
        { $inc: { totalRegistered: 1 } },
      );
      capacityReserved = true;
    }
    const reservedTicket = await TicketCategory.findOneAndUpdate(
      {
        _id: ticket._id,
        eventId: event._id,
        $expr: { $lt: ["$soldCount", "$quantity"] },
      },
      { $inc: { soldCount: 1 } },
    );
    if (!reservedTicket)
      throw new ApiError(409, "SOLD_OUT", "This ticket category is sold out");
    ticketReserved = true;
    const answers = event.formFields.map((field) => ({
      key: field.key,
      label: field.label,
      type: field.type,
      value: parsed.data[field.key],
    }));
    let registration;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        registration = await Registration.create({
          eventId: event._id,
          ticketCategoryId: ticket._id,
          registrationId: generateRegistrationId(),
          name: parsed.data.fullName,
          email: parsed.data.email?.toLowerCase(),
          phone: parsed.data.phone,
          answers,
        });
        break;
      } catch (error) {
        if (
          error.code !== 11000 ||
          !error.keyPattern?.registrationId ||
          attempt === 2
        )
          throw error;
      }
    }
    void sendConfirmation(registration, event, ticket);
    return {
      registrationId: registration.registrationId,
      name: registration.name,
      email: registration.email,
      eventTitle: event.title,
      ticket: ticket.name,
    };
  } catch (error) {
    if (ticketReserved)
      await TicketCategory.updateOne(
        { _id: ticket._id },
        { $inc: { soldCount: -1 } },
      );
    if (capacityReserved)
      await Event.updateOne(
        { _id: event._id },
        { $inc: { totalRegistered: -1 } },
      );
    if (error.code === 11000)
      throw new ApiError(
        409,
        "ALREADY_REGISTERED",
        "This email is already registered for the event",
      );
    throw error;
  }
}
