import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import apiRoutes from "./routes/index.js";
import { sanitizeRequest } from "./middleware/sanitize.js";
import { health } from "./controllers/healthController.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import pinoHttp from "pino-http";
import { randomUUID } from "node:crypto";

const app = express();
app.set("trust proxy", 1);
app.use(
  pinoHttp({
    logger,
    genReqId(req, res) {
      const forwardedId = req.headers["x-request-id"];
      const requestId =
        typeof forwardedId === "string" && /^[a-zA-Z0-9._-]{1,100}$/.test(forwardedId)
          ? forwardedId
          : randomUUID();
      res.setHeader("x-request-id", requestId);
      return requestId;
    },
    customLogLevel(_req, res, error) {
      if (error || res.statusCode >= 500) return "error";
      if (res.statusCode >= 400) return "warn";
      return "info";
    },
    customSuccessMessage(req, res) {
      return `${req.method} ${req.path} completed with ${res.statusCode}`;
    },
    customErrorMessage(req, res) {
      return `${req.method} ${req.path} failed with ${res.statusCode}`;
    },
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.path,
          remoteAddress: req.remoteAddress,
        };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);
app.use((req, _res, next) => {
  req.log.info(
    { method: req.method, url: req.path, remoteAddress: req.ip },
    "Request received",
  );
  next();
});
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(sanitizeRequest);
app.get("/health", health);
app.use("/api", apiRoutes);
app.use(notFound);
app.use(errorHandler);
export default app;
