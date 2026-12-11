export function validate(schemas) {
  return (req, _res, next) => {
    try {
      for (const key of ["body", "query", "params"]) {
        if (!schemas[key]) continue;
        const parsed = schemas[key].parse(req[key]);
        if (key === "query") {
          Object.defineProperty(req, "query", { configurable: true, enumerable: true, writable: true, value: parsed });
        } else req[key] = parsed;
      }
      next();
    } catch (error) { next(error); }
  };
}
