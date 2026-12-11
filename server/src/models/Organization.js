import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: { type: String, required: true },
    passwordHash: { type: String, required: true, select: false },
    logoUrl: String,
    description: String,
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
export default mongoose.model("Organization", schema);
