import mongoose from "mongoose";
const sectionSchema = new mongoose.Schema(
  {
    id: String,
    type: String,
    title: String,
    enabled: { type: Boolean, default: true },
    order: Number,
    content: mongoose.Schema.Types.Mixed,
  },
  { _id: false },
);
const fieldSchema = new mongoose.Schema(
  {
    key: String,
    label: String,
    type: String,
    required: Boolean,
    placeholder: String,
    options: [String],
    validation: mongoose.Schema.Types.Mixed,
    order: Number,
    isSystem: Boolean,
  },
  { _id: false },
);
const pageSchema = new mongoose.Schema(
  {
    template: String,
    headline: String,
    subheadline: String,
    textAlignment: String,
    heroPadding: String,
    heroImageSource: String,
    heroImageUrl: String,
    theme: {
      primaryColor: String,
      backgroundColor: String,
      textColor: String,
      fontFamily: String,
    },
    sections: [sectionSchema],
  },
  { _id: false },
);
const schema = new mongoose.Schema(
  {
    orgId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true, index: true },
    description: String,
    category: String,
    date: Date,
    startTime: String,
    endTime: String,
    mode: { type: String, enum: ["online", "offline"], default: "offline" },
    venue: String,
    onlineLink: String,
    bannerUrl: String,
    logoUrl: String,
    organizerName: String,
    contactEmail: String,
    contactPhone: String,
    status: {
      type: String,
      enum: ["draft", "published", "cancelled"],
      default: "draft",
    },
    registrationsClosed: { type: Boolean, default: false },
    maxRegistrations: Number,
    registrationStart: Date,
    registrationEnd: Date,
    totalRegistered: { type: Number, default: 0 },
    page: pageSchema,
    formFields: [fieldSchema],
    gallery: [String],
    promoVideoUrl: String,
    cancellationReason: String,
  },
  { timestamps: true },
);
export default mongoose.model("Event", schema);
