import { resend } from "../config/resend.js";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import Registration from "../models/Registration.js";
const escapeHtml = (value = "") =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
export async function sendConfirmation(registration, event, ticket) {
  try {
    if (!resend) throw new Error("Resend is not configured");
    const title = escapeHtml(event.title);
    const ticketName = escapeHtml(ticket?.name || "Ticket");
    const registrationId = escapeHtml(registration.registrationId);
    const attendeeName = escapeHtml(registration.name || "there");
    const organizerName = escapeHtml(event.organizerName || "Event organizer");
    const eventUrl = `${env.PUBLIC_APP_URL.replace(/\/+$/, "")}/event/${encodeURIComponent(event.slug)}`;
    const safeEventUrl = escapeHtml(eventUrl);
    const eventDate = event.date
      ? new Intl.DateTimeFormat("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC",
        }).format(new Date(event.date))
      : "Date to be announced";
    const eventTime = [event.startTime, event.endTime]
      .filter(Boolean)
      .join(" – ");
    const location = event.mode === "online" ? "Online event" : event.venue;
    const contactEmail = event.contactEmail?.trim();
    const contactPhone = event.contactPhone?.trim();
    const contactDetails = [
      contactEmail
        ? `<a href="mailto:${escapeHtml(contactEmail)}" style="color:#28674c;text-decoration:none">${escapeHtml(contactEmail)}</a>`
        : "",
      contactPhone
        ? `<a href="tel:${escapeHtml(contactPhone)}" style="color:#28674c;text-decoration:none">${escapeHtml(contactPhone)}</a>`
        : "",
    ].filter(Boolean);
    const plainContact = [contactEmail, contactPhone]
      .filter(Boolean)
      .join(" · ");
    const text = [
      `Hi ${registration.name || "there"},`,
      `Your registration for ${event.title} is confirmed.`,
      `Date: ${eventDate}${eventTime ? ` · ${eventTime}` : ""}`,
      location ? `Location: ${location}` : "",
      `Ticket: ${ticket?.name || "Ticket"}`,
      `Registration ID: ${registration.registrationId}`,
      `Event details: ${eventUrl}`,
      plainContact
        ? `Contact ${event.organizerName || "the organizer"}: ${plainContact}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");
    const result = await resend.emails.send({
      from: env.EMAIL_FROM,
      to: registration.email,
      subject: `Registration confirmed: ${event.title.replace(/[\r\n]+/g, " ").slice(0, 150)}`,
      text,
      html: `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px 12px;background:#f4f6f2;color:#263128;font-family:Arial,Helvetica,sans-serif">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0">Your place for ${title} is confirmed.</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;border:1px solid #e3e8e1;border-radius:14px;background:#ffffff;border-collapse:separate">
          <tr><td style="padding:24px 28px 18px;border-bottom:1px solid #edf0eb">
            <span style="display:inline-block;padding:7px 9px;border-radius:7px;background:#28674c;color:#ffffff;font-size:14px;font-weight:700">g</span>
            <span style="margin-left:8px;color:#263128;font-size:15px;font-weight:700">gather</span>
          </td></tr>
          <tr><td style="padding:26px 28px 8px">
            <div style="margin-bottom:8px;color:#28674c;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase">Registration confirmed</div>
            <h1 style="margin:0;color:#202720;font-size:24px;line-height:1.25">You’re on the list, ${attendeeName}.</h1>
            <p style="margin:10px 0 0;color:#647067;font-size:14px;line-height:1.6">Your place at <strong style="color:#263128">${title}</strong> is saved.</p>
          </td></tr>
          <tr><td style="padding:16px 28px 0">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse">
              <tr><td style="padding:10px 0;border-bottom:1px solid #edf0eb;color:#788178;font-size:11px">Date${eventTime ? ` · ${escapeHtml(eventTime)}` : ""}</td><td align="right" style="padding:10px 0;border-bottom:1px solid #edf0eb;color:#263128;font-size:12px;font-weight:700">${escapeHtml(eventDate)}</td></tr>
              ${location ? `<tr><td style="padding:10px 0;border-bottom:1px solid #edf0eb;color:#788178;font-size:11px">Location</td><td align="right" style="padding:10px 0;border-bottom:1px solid #edf0eb;color:#263128;font-size:12px;font-weight:700">${escapeHtml(location)}</td></tr>` : ""}
              <tr><td style="padding:10px 0;border-bottom:1px solid #edf0eb;color:#788178;font-size:11px">Ticket</td><td align="right" style="padding:10px 0;border-bottom:1px solid #edf0eb;color:#263128;font-size:12px;font-weight:700">${ticketName}</td></tr>
            </table>
          </td></tr>
          <tr><td style="padding:18px 28px 0">
            <div style="padding:13px 15px;border:1px dashed #cad6c8;border-radius:9px;background:#f8faf7">
              <div style="margin-bottom:5px;color:#788178;font-size:10px;text-transform:uppercase;letter-spacing:1px">Registration ID</div>
              <div style="color:#263128;font-size:18px;font-weight:700;letter-spacing:.5px">${registrationId}</div>
            </div>
          </td></tr>
          <tr><td style="padding:20px 28px 0">
            <a href="${safeEventUrl}" style="display:inline-block;padding:12px 17px;border-radius:8px;background:#28674c;color:#ffffff;font-size:12px;font-weight:700;text-decoration:none">View event details</a>
          </td></tr>
          <tr><td style="padding:20px 28px 25px">
            <p style="margin:0 0 5px;color:#788178;font-size:11px">Questions? Contact ${organizerName}${contactDetails.length ? ":" : " through the event page."}</p>
            ${contactDetails.length ? `<p style="margin:0;color:#28674c;font-size:12px;line-height:1.7">${contactDetails.join("<br>")}</p>` : ""}
          </td></tr>
        </table>
        <p style="margin:14px 0 0;color:#8a9289;font-size:10px">Keep this email handy as your ticket confirmation.</p>
      </td></tr>
    </table>
  </body>
</html>`,
    });
    if (result.error)
      throw new Error(result.error.message || "Resend rejected the message");
    await Registration.updateOne(
      { _id: registration._id },
      { emailStatus: "sent" },
    );
  } catch (error) {
    logger.error({ err: error }, "Confirmation email delivery failed");
    await Registration.updateOne(
      { _id: registration._id },
      { emailStatus: "failed" },
    ).catch(() => {});
  }
}
