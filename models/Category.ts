import mongoose, { Schema, type InferSchemaType } from "mongoose";

const categorySchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  key: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 60 },
  createdAt: { type: Date, default: Date.now },
}, { versionKey: false });

export type CategoryRecord = InferSchemaType<typeof categorySchema>;
const Category = mongoose.models.Category || mongoose.model("Category", categorySchema);
export default Category;
