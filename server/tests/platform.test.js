import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../src/app.js";
import { env } from "../src/config/env.js";
import Organization from "../src/models/Organization.js";
import Event from "../src/models/Event.js";
import TicketCategory from "../src/models/TicketCategory.js";
import Registration from "../src/models/Registration.js";

let orgA; let orgB; let eventB; let ticket;
const authCookie = (orgId) => `token=${jwt.sign({ sub: orgId.toString(), role: "organization" }, env.JWT_SECRET)}`;

before(async () => {
  if (!process.env.MONGODB_URI_TEST) throw new Error("Set MONGODB_URI_TEST to a disposable MongoDB database before running tests");
  await mongoose.connect(process.env.MONGODB_URI_TEST);
  await Promise.all([Organization.deleteMany({ email: /platform-test/ }), Event.deleteMany({ title: /Platform Test/ })]);
  orgA = await Organization.create({ name: "Platform Test A", email: "platform-test-a@example.com", phone: "12345678", passwordHash: await bcrypt.hash("Pass123456", 4) });
  orgB = await Organization.create({ name: "Platform Test B", email: "platform-test-b@example.com", phone: "12345678", passwordHash: await bcrypt.hash("Pass123456", 4) });
  eventB = await Event.create({ orgId: orgB._id, title: "Platform Test Event", slug: `platform-test-${Date.now()}`, status: "published", maxRegistrations: 1, registrationEnd: new Date(Date.now() + 86400000), formFields: [
    { key: "fullName", label: "Full name", type: "text", required: true }, { key: "email", label: "Email", type: "email", required: true }, { key: "phone", label: "Phone", type: "phone", required: false }
  ] });
  ticket = await TicketCategory.create({ eventId: eventB._id, name: "One seat", quantity: 1 });
});

after(async () => {
  if (eventB) await Promise.all([Registration.deleteMany({ eventId: eventB._id }), TicketCategory.deleteMany({ eventId: eventB._id }), Event.deleteOne({ _id: eventB._id })]);
  if (orgA && orgB) await Organization.deleteMany({ _id: { $in: [orgA._id, orgB._id] } });
  await mongoose.disconnect();
});

test("an organization cannot read another organization's event", async () => {
  const response = await request(app).get(`/api/events/${eventB._id}`).set("Cookie", authCookie(orgA._id));
  assert.equal(response.statusCode, 404);
  assert.equal(response.body.error.code, "EVENT_NOT_FOUND");
});

test("ticket and event capacity prevent a second registration", async () => {
  const url = `/api/public/events/${eventB.slug}/register`;
  const first = await request(app).post(url).send({ ticketCategoryId: ticket._id.toString(), answers: { fullName: "First Guest", email: "first-platform-test@example.com", phone: "12345678" } });
  assert.equal(first.statusCode, 200);
  const second = await request(app).post(url).send({ ticketCategoryId: ticket._id.toString(), answers: { fullName: "Second Guest", email: "second-platform-test@example.com", phone: "12345678" } });
  assert.equal(second.statusCode, 409);
  assert.equal(second.body.error.code, "SOLD_OUT");
});
