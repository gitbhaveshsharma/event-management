import rateLimit from "express-rate-limit";
const limiter = (limit, windowMs) => rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, message: { success: false, error: { code: "RATE_LIMITED", message: "Too many requests. Try again later.", details: [] } } });
export const authLimiter = limiter(10, 15 * 60 * 1000);
export const registrationLimiter = limiter(8, 60 * 1000);
export const publicLimiter = limiter(120, 60 * 1000);
