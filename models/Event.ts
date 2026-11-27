import mongoose, { Schema, type InferSchemaType } from "mongoose";

const eventSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 140 },
  description: { type: String, required: true, maxlength: 5000 },
  category: { type: String, required: true, trim: true, maxlength: 60 },
  location: { type: String, required: true, trim: true, maxlength: 180 },
  date: { type: Date, required: true, index: true },
  time: { type: String, default: "6:00 PM", trim: true, maxlength: 30 },
  price: { type: Number, required: true, min: 0 },
  totalSeats: { type: Number, required: true, min: 1 },
  availableSeats: { type: Number, required: true, min: 0 },
  cancellationCutoffHours: { type: Number, default: 24, min: 0, max: 8760 },
  imageUrl: { type: String, default: "" },
  createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  createdAt: { type: Date, default: Date.now },
}, { versionKey: false });

eventSchema.index({ title: "text", description: "text", location: "text", category: "text" });
export type EventRecord = InferSchemaType<typeof eventSchema>;
const Event = mongoose.models.Event || mongoose.model("Event", eventSchema);
export default Event;
