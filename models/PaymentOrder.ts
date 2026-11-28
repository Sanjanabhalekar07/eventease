import mongoose, { Schema, type InferSchemaType } from "mongoose";

const paymentOrderSchema = new Schema({
  razorpayOrderId: { type: String, required: true, unique: true },
  paymentId: { type: String, unique: true, sparse: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
  tickets: { type: Number, required: true, min: 1, max: 8 },
  amountPaise: { type: Number, required: true, min: 1 },
  status: { type: String, enum: ["pending", "completed", "refund_pending", "refunded"], default: "pending", required: true },
  bookingId: { type: Schema.Types.ObjectId, ref: "Booking" },
  createdAt: { type: Date, default: Date.now },
}, { versionKey: false });

export type PaymentOrderRecord = InferSchemaType<typeof paymentOrderSchema>;
const PaymentOrder = mongoose.models.PaymentOrder || mongoose.model("PaymentOrder", paymentOrderSchema);
export default PaymentOrder;
