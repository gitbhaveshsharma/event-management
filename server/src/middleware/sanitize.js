function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => !key.startsWith("$") && !key.includes(".")).map(([key, item]) => [key, clean(item)]));
}
export function sanitizeRequest(req, _res, next) {
  if (req.body) req.body = clean(req.body);
  if (req.query) Object.defineProperty(req, "query", { configurable: true, enumerable: true, writable: true, value: clean(req.query) });
  next();
}
