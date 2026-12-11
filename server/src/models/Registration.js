import mongoose from "mongoose";
const answerSchema = new mongoose.Schema(
  {
    key: String,
    label: String,
    type: String,
    value: mongoose.Schema.Types.Mixed,
  },
  { _id: false },
);
const schema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Event",
    required: true,
  },
  ticketCategoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "TicketCategory",
    required: true,
  },
  registrationId: { type: String, unique: true, required: true },
  name: String,
  email: { type: String, lowercase: true },
  phone: String,
  answers: [answerSchema],
  emailStatus: {
    type: String,
    enum: ["pending", "sent", "failed"],
    default: "pending",
  },
  createdAt: { type: Date, default: Date.now },
});
schema.index({ eventId: 1, email: 1 }, { unique: true });
schema.index({ eventId: 1, createdAt: -1 });
export default mongoose.model("Registration", schema);
