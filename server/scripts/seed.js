import bcrypt from "bcryptjs";
import { connectDatabase } from "../src/config/db.js";
import { env } from "../src/config/env.js";
import Organization from "../src/models/Organization.js";
import Event from "../src/models/Event.js";
import TicketCategory from "../src/models/TicketCategory.js";
import Registration from "../src/models/Registration.js";
import Admin from "../src/models/Admin.js";
import { generateRegistrationId } from "../src/utils/generateRegistrationId.js";

await connectDatabase();
await Promise.all([
  Registration.deleteMany({}),
  TicketCategory.deleteMany({}),
  Event.deleteMany({ slug: "addon-demo-day" }),
  Organization.deleteMany({ email: "demo@example.com" }),
]);
const org = await Organization.create({
  name: "Addon Demo Organization",
  email: "demo@example.com",
  phone: "+1 555 0100",
  passwordHash: await bcrypt.hash("DemoPass123!", 12),
  description: "Demo organization for local development",
});
const event = await Event.create({
  orgId: org._id,
  title: "Addon Demo Day",
  slug: "addon-demo-day",
  description: "A practical day of talks and community.",
  category: "Technology",
  date: new Date(Date.now() + 30 * 86400000),
  startTime: "09:00",
  endTime: "17:00",
  mode: "offline",
  venue: "Innovation Hall",
  organizerName: org.name,
  contactEmail: org.email,
  status: "published",
  maxRegistrations: 60,
  registrationStart: new Date(Date.now() - 86400000),
  registrationEnd: new Date(Date.now() + 20 * 86400000),
  totalRegistered: 15,
  page: {
    template: "classic",
    headline: "Addon Demo Day",
    subheadline: "Meet, learn and build together",
    theme: {
      primaryColor: "#2563eb",
      backgroundColor: "#ffffff",
      textColor: "#111827",
      fontFamily: "Inter",
    },
    sections: [
      {
        id: "about",
        type: "about",
        title: "About the Event",
        enabled: true,
        order: 0,
        content: {
          body: "A day for people who build useful software.",
          highlights: ["Expert talks", "Community networking"],
        },
      },
      {
        id: "schedule",
        type: "schedule",
        title: "Schedule",
        enabled: true,
        order: 1,
        content: {
          items: [
            { time: "09:00", title: "Welcome", description: "Doors open" },
          ],
        },
      },
      {
        id: "speakers",
        type: "speakers",
        title: "Speakers",
        enabled: true,
        order: 2,
        content: {
          items: [
            {
              name: "Avery Lee",
              role: "Engineer",
              bio: "Builds developer tools",
              photoUrl: "",
            },
          ],
        },
      },
      {
        id: "sponsors",
        type: "sponsors",
        title: "Sponsors",
        enabled: true,
        order: 3,
        content: {
          items: [
            {
              name: "Community Labs",
              logoUrl: "",
              websiteUrl: "https://example.com",
            },
          ],
        },
      },
      {
        id: "venue",
        type: "venue",
        title: "Venue",
        enabled: true,
        order: 4,
        content: {
          address: "Innovation Hall",
          mapUrl: "",
          notes: "Step-free access",
        },
      },
      {
        id: "faqs",
        type: "faqs",
        title: "FAQs",
        enabled: true,
        order: 5,
        content: { items: [{ question: "Is it free?", answer: "Yes." }] },
      },
      {
        id: "contact",
        type: "contact",
        title: "Contact",
        enabled: true,
        order: 6,
        content: {
          email: org.email,
          phone: org.phone,
          website: "https://example.com",
        },
      },
    ],
  },
  formFields: [
    {
      key: "fullName",
      label: "Full name",
      type: "text",
      required: true,
      order: 0,
      isSystem: true,
    },
    {
      key: "email",
      label: "Email",
      type: "email",
      required: true,
      order: 1,
      isSystem: true,
    },
    {
      key: "phone",
      label: "Phone",
      type: "phone",
      required: false,
      order: 2,
      isSystem: true,
    },
    { key: "school", label: "School", type: "text", required: false, order: 3 },
    {
      key: "track",
      label: "Track",
      type: "dropdown",
      required: true,
      options: ["Frontend", "Backend", "Design"],
      order: 4,
    },
    {
      key: "dietary",
      label: "Dietary needs",
      type: "textarea",
      required: false,
      order: 5,
    },
  ],
});
const [general, student, vip] = await TicketCategory.create([
  {
    eventId: event._id,
    name: "General",
    description: "General admission",
    quantity: 30,
  },
  {
    eventId: event._id,
    name: "Student Pass",
    description: "Student admission",
    quantity: 20,
  },
  {
    eventId: event._id,
    name: "VIP",
    description: "Priority seating",
    quantity: 10,
  },
]);
const categories = [general, student, vip];
for (let index = 0; index < 15; index++) {
  const name = `Demo Attendee ${index + 1}`;
  const email = `attendee${index + 1}@example.com`;
  const ticket = categories[index % categories.length];
  await Registration.create({
    eventId: event._id,
    ticketCategoryId: ticket._id,
    registrationId: generateRegistrationId(),
    name,
    email,
    phone: `+1555010${String(index).padStart(3, "0")}`,
    answers: [
      { key: "fullName", label: "Full name", type: "text", value: name },
      { key: "email", label: "Email", type: "email", value: email },
      {
        key: "track",
        label: "Track",
        type: "dropdown",
        value: ["Frontend", "Backend", "Design"][index % 3],
      },
    ],
    emailStatus: "sent",
    createdAt: new Date(Date.now() - index * 3600000),
  });
  ticket.soldCount += 1;
}
await Promise.all(categories.map((ticket) => ticket.save()));
if (env.ADMIN_EMAIL && env.ADMIN_PASSWORD)
  await Admin.findOneAndUpdate(
    { email: env.ADMIN_EMAIL.toLowerCase() },
    {
      email: env.ADMIN_EMAIL.toLowerCase(),
      passwordHash: await bcrypt.hash(env.ADMIN_PASSWORD, 12),
    },
    { upsert: true, new: true },
  );
console.log(
  "Seed complete. Organization: demo@example.com / DemoPass123!; demo event: addon-demo-day",
);
if (env.ADMIN_EMAIL)
  console.log(`Admin: ${env.ADMIN_EMAIL} (password from ADMIN_PASSWORD)`);
process.exit(0);
