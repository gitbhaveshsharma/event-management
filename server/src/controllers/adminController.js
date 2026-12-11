import bcrypt from "bcryptjs";
import Admin from "../models/Admin.js";
import Event from "../models/Event.js";
import Organization from "../models/Organization.js";
import Registration from "../models/Registration.js";
import { ApiError } from "../utils/ApiError.js";
import { cookieOptions, tokenFor, orgView } from "./routeControllerUtils.js";

export async function login(req, res) {
  const admin = await Admin.findOne({
    email: req.body.email.toLowerCase(),
  }).select("+passwordHash");
  if (
    !admin ||
    !(await bcrypt.compare(req.body.password, admin.passwordHash))
  ) {
    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "Email or password is incorrect",
    );
  }
  res.cookie(
    "token",
    tokenFor({ sub: admin._id.toString(), role: "admin" }),
    cookieOptions(),
  );
  res.json({ success: true, data: { email: admin.email } });
}

export async function stats(_req, res) {
  res.json({
    success: true,
    data: {
      organizations: await Organization.countDocuments(),
      events: await Event.countDocuments(),
      registrations: await Registration.countDocuments(),
    },
  });
}

export async function listOrganizations(_req, res) {
  const organizations = await Organization.find()
    .select("-passwordHash")
    .sort({ createdAt: -1 });
  res.json({ success: true, data: organizations });
}

export async function setOrganizationStatus(req, res) {
  const org = await Organization.findByIdAndUpdate(
    req.params.id,
    { isActive: req.body.isActive },
    { new: true },
  );
  if (!org)
    throw new ApiError(
      404,
      "ORGANIZATION_NOT_FOUND",
      "Organization was not found",
    );
  res.json({ success: true, data: orgView(org) });
}

export async function listEvents(_req, res) {
  const events = await Event.find()
    .populate("orgId", "name email")
    .sort({ createdAt: -1 });
  res.json({ success: true, data: events });
}

export async function takeDownEvent(req, res) {
  const event = await Event.findByIdAndUpdate(
    req.params.id,
    {
      status: "cancelled",
      cancellationReason: req.body.reason,
    },
    { new: true },
  );
  if (!event) throw new ApiError(404, "EVENT_NOT_FOUND", "Event was not found");
  res.json({ success: true, data: event });
}
