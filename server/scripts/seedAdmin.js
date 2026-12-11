import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/db.js";
import { env } from "../src/config/env.js";
import Admin from "../src/models/Admin.js";

if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env first.");
  process.exit(1);
}

try {
  await connectDatabase();
  await Admin.findOneAndUpdate(
    { email: env.ADMIN_EMAIL.toLowerCase() },
    {
      email: env.ADMIN_EMAIL.toLowerCase(),
      passwordHash: await bcrypt.hash(env.ADMIN_PASSWORD, 12),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  console.log(`Admin account configured for ${env.ADMIN_EMAIL.toLowerCase()}.`);
} catch (error) {
  console.error("Could not configure admin account.", error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
