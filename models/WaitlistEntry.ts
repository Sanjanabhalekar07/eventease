import mongoose, { Schema, type InferSchemaType } from "mongoose";

const waitlistEntrySchema = new Schema({
  eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  tickets: { type: Number, required: true, min: 1, max: 8 },
  status: { type: String, enum: ["waiting", "left"], default: "waiting", required: true },
  notifiedAt: { type: Date, default: undefined },
  createdAt: { type: Date, default: Date.now },
}, { versionKey: false });

waitlistEntrySchema.index({ eventId: 1, userId: 1 }, { unique: true });
export type WaitlistEntryRecord = InferSchemaType<typeof waitlistEntrySchema>;
const WaitlistEntry = mongoose.models.WaitlistEntry || mongoose.model("WaitlistEntry", waitlistEntrySchema);
export default WaitlistEntry;
