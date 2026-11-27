import mongoose, { Schema, type InferSchemaType } from "mongoose";

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  avatarUrl: { type: String, default: "", maxlength: 300 },
  role: { type: String, enum: ["user", "admin"], default: "user", required: true },
  createdAt: { type: Date, default: Date.now },
}, { versionKey: false });

export type UserRecord = InferSchemaType<typeof userSchema>;
const User = mongoose.models.User || mongoose.model("User", userSchema);
export default User;
