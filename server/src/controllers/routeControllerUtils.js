import jwt from "jsonwebtoken";
import { asyncHandler } from "../utils/asyncHandler.js";
import { env } from "../config/env.js";

export const wrap = asyncHandler;
export const ok = (res, data, message) =>
  res.json({ success: true, data, ...(message ? { message } : {}) });
export const cookieOptions = () => ({
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});
export const tokenFor = (payload) =>
  jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
export const orgView = (org) => ({
  id: org._id,
  name: org.name,
  email: org.email,
  phone: org.phone,
  logoUrl: org.logoUrl,
  description: org.description,
});
export const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
