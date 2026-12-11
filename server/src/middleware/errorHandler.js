import { ZodError } from "zod";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { ApiError } from "../utils/ApiError.js";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";

export function notFound(req, res, next) {
  next(new ApiError(404, "NOT_FOUND", `Route ${req.method} ${req.path} was not found`));
}

export function errorHandler(error, req, res, _next) {
  let status = error.statusCode || 500;
  let code = error.code || "INTERNAL_ERROR";
  let message = error.message || "An unexpected error occurred";
  let details = error.details || [];
  if (error instanceof ZodError) {
    status = 400; code = "VALIDATION_ERROR"; message = "Request validation failed";
    details = error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message }));
  } else if (error instanceof mongoose.Error.ValidationError) {
    status = 400; code = "VALIDATION_ERROR"; message = "Request validation failed";
    details = Object.values(error.errors).map((item) => ({ field: item.path, message: item.message }));
  } else if (error instanceof mongoose.Error.CastError) {
    status = 400; code = "INVALID_ID"; message = "A supplied identifier is invalid";
  } else if (error instanceof SyntaxError && "body" in error) {
    status = 400; code = "INVALID_JSON"; message = "Request body contains invalid JSON";
  } else if (error?.name === "MulterError") {
    status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400; code = error.code === "LIMIT_FILE_SIZE" ? "FILE_TOO_LARGE" : "INVALID_FILE"; message = error.code === "LIMIT_FILE_SIZE" ? "Uploaded images must be 5 MB or smaller" : "Invalid upload";
  } else if (error?.message?.startsWith("Only JPEG, PNG, WebP")) {
    status = 400; code = "INVALID_FILE"; message = error.message;
  } else if (error?.code === 11000) {
    status = 409; code = "CONFLICT"; message = "A record with these details already exists";
  } else if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
    status = 401; code = "UNAUTHORIZED"; message = "Authentication is required";
  }
  const log = req.log || logger;
  const context = {
    requestId: req.id,
    method: req.method,
    url: req.path,
    statusCode: status,
    errorCode: code,
  };
  if (status >= 500) log.error({ ...context, err: error }, "Request failed");
  else log.warn(context, "Request failed");
  if (env.NODE_ENV === "production" && status >= 500) message = "An unexpected error occurred";
  res.status(status).json({ success: false, error: { code, message, details } });
}
