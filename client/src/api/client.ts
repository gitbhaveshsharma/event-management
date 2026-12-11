import axios, { AxiosError } from "axios";
import type { ApiDetail } from "./types";

export class ApiError extends Error {
  status: number;
  code: string;
  details: ApiDetail[];
  constructor(status: number, code: string, message: string, details: ApiDetail[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  withCredentials: true,
});
let unauthorizedHandler: (() => void) | undefined;
export const setUnauthorizedHandler = (handler: () => void) => {
  unauthorizedHandler = handler;
};

api.interceptors.response.use(
  (response) => {
    const payload = response.data as { success?: boolean; data?: unknown };
    if (payload && typeof payload === "object" && "success" in payload)
      response.data = payload.data;
    return response;
  },
  (
    error: AxiosError<{
      error?: { code?: string; message?: string; details?: ApiDetail[] };
    }>,
  ) => {
    if (!error.response)
      return Promise.reject(new ApiError(0, "NETWORK_ERROR", "Can't reach the server"));
    const body = error.response.data?.error;
    const apiError = new ApiError(
      error.response.status,
      body?.code || "INTERNAL_ERROR",
      body?.message || "Something went wrong",
      body?.details || [],
    );
    if (
      apiError.status === 401 &&
      !error.config?.url?.endsWith("/auth/me") &&
      !location.pathname.startsWith("/login") &&
      !location.pathname.startsWith("/signup") &&
      !location.pathname.startsWith("/admin") &&
      !location.pathname.startsWith("/event/") &&
      !location.pathname.startsWith("/registration/")
    )
      unauthorizedHandler?.();
    return Promise.reject(apiError);
  },
);

export function getErrorMessage(code: string) {
  const messages: Record<string, string> = {
    NETWORK_ERROR: "Can't reach the server. Check your connection and try again.",
    UNAUTHORIZED: "Your session has ended. Please sign in again.",
    FORBIDDEN: "You don't have permission to do that.",
    NOT_FOUND: "We couldn't find what you were looking for.",
    EVENT_NOT_FOUND: "This event could not be found.",
    EVENT_CANCELLED:
      "This event was cancelled by platform support and cannot be published. Review the cancellation reason in the event workspace.",
    REGISTRATION_NOT_FOUND: "This registration could not be found.",
    VALIDATION_ERROR: "Check the highlighted fields and try again.",
    INVALID_CREDENTIALS: "Email or password is incorrect.",
    ACCOUNT_INACTIVE: "This organization account is deactivated.",
    EMAIL_IN_USE: "An organization already uses this email.",
    SOLD_OUT: "This event or ticket has sold out.",
    ALREADY_REGISTERED: "This email is already registered for the event.",
    REGISTRATION_CLOSED: "Registrations are closed by the organizer.",
    REGISTRATION_NOT_STARTED: "Registration has not started yet.",
    REGISTRATION_ENDED: "Registration has ended.",
    CAPACITY_EXCEEDED: "Ticket quantities exceed the event capacity.",
    QUANTITY_BELOW_SOLD: "Quantity cannot be lower than tickets already sold.",
    TICKET_HAS_REGISTRATIONS:
      "This ticket category has registrations and cannot be deleted.",
    RATE_LIMITED: "Too many attempts. Please wait a moment and try again.",
    CONFLICT: "This change conflicts with existing data.",
    INVALID_ID: "This item could not be found.",
    INTERNAL_ERROR: "Something went wrong. Please try again.",
  };
  return messages[code] || "Something went wrong. Please try again.";
}
