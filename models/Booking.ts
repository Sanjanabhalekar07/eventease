import mongoose, { Schema, type InferSchemaType } from "mongoose";

const bookingSchema = new Schema({
  eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  tickets: { type: Number, required: true, min: 1 },
  totalPrice: { type: Number, required: true, min: 0 },
  bookingCode: { type: String, required: true, unique: true },
  paymentId: { type: String, unique: true, sparse: true },
  refundStatus: { type: String, enum: ["none", "pending", "submitted"], default: "none", required: true },
  status: { type: String, enum: ["confirmed", "cancelled"], default: "confirmed", required: true },
  createdAt: { type: Date, default: Date.now },
}, { versionKey: false });

export type BookingRecord = InferSchemaType<typeof bookingSchema>;
const Booking = mongoose.models.Booking || mongoose.model("Booking", bookingSchema);
export default Booking;
