import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Organization from "../models/Organization.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { uploadImage } from "../services/uploadService.js";

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});
const createToken = (sub, role) =>
  jwt.sign({ sub, role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
const publicOrganization = (org) => ({
  id: org._id,
  name: org.name,
  email: org.email,
  phone: org.phone,
  logoUrl: org.logoUrl,
  description: org.description,
});

export async function register(req, res) {
  const email = req.body.email.toLowerCase();
  if (await Organization.exists({ email })) {
    throw new ApiError(
      409,
      "EMAIL_IN_USE",
      "An organization already uses this email",
    );
  }
  const org = await Organization.create({
    ...req.body,
    email,
    passwordHash: await bcrypt.hash(req.body.password, 12),
    logoUrl: await uploadImage(req.file),
  });
  res.cookie(
    "token",
    createToken(org._id.toString(), "organization"),
    cookieOptions(),
  );
  res.status(201).json({
    success: true,
    data: { organization: publicOrganization(org) },
    message: "Organization created",
  });
}

export async function login(req, res) {
  const org = await Organization.findOne({
    email: req.body.email.toLowerCase(),
  }).select("+passwordHash");
  if (!org || !(await bcrypt.compare(req.body.password, org.passwordHash))) {
    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "Email or password is incorrect",
    );
  }
  if (!org.isActive)
    throw new ApiError(
      403,
      "ACCOUNT_INACTIVE",
      "This organization account is deactivated",
    );
  res.cookie(
    "token",
    createToken(org._id.toString(), "organization"),
    cookieOptions(),
  );
  res.json({ success: true, data: { organization: publicOrganization(org) } });
}

export function logout(_req, res) {
  res.clearCookie("token", { ...cookieOptions(), maxAge: undefined });
  res.json({ success: true, data: null, message: "Logged out" });
}

export function me(req, res) {
  res.json({
    success: true,
    data: { organization: publicOrganization(req.org) },
  });
}
