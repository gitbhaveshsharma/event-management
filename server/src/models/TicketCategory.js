import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    name: { type: String, required: true },
    description: String,
    quantity: { type: Number, required: true, min: 0 },
    soldCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);
schema.index({ eventId: 1, name: 1 }, { unique: true });
export default mongoose.model("TicketCategory", schema);
