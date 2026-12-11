import jwt from "jsonwebtoken";
import Organization from "../models/Organization.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
export async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies?.token;
    if (!token) throw new ApiError(401, "UNAUTHORIZED", "Authentication is required");
    const payload = jwt.verify(token, env.JWT_SECRET);
    if (payload.role === "admin") throw new ApiError(403, "FORBIDDEN", "Organization access is required");
    const org = await Organization.findById(payload.sub);
    if (!org || !org.isActive) throw new ApiError(401, "UNAUTHORIZED", "Authentication is required");
    req.org = org;
    next();
  } catch (error) { next(error); }
}
export function requireAdmin(req, _res, next) {
  try {
    const payload = jwt.verify(req.cookies?.token || "", env.JWT_SECRET);
    if (payload.role !== "admin") throw new ApiError(403, "FORBIDDEN", "Administrator access is required");
    req.admin = payload;
    next();
  } catch (error) { next(error); }
}
