import app from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase } from "./config/db.js";
import mongoose from "mongoose";
import { logger } from "./config/logger.js";

let server;
try {
  await connectDatabase();
  server = app.listen(env.PORT, "0.0.0.0", () =>
    logger.info({ port: env.PORT }, "API listening"),
  );
} catch (error) {
  logger.fatal({ err: error }, "Server startup failed");
  process.exit(1);
}

process.on("SIGTERM", () => {
  logger.info("SIGTERM received; shutting down");
  if (server)
    server.close(async () => {
      await mongoose.disconnect();
      logger.info("Server shut down cleanly");
      process.exit(0);
    });
  else process.exit(0);
});
