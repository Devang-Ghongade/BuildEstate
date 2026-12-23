import mongoose from "mongoose";

const inquirySchema = new mongoose.Schema({
  propertyId: { type: String, required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  type: { type: String, enum: ["contact", "viewing"], required: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
  phone: { type: String, required: true, trim: true, maxlength: 16 },
  message: { type: String, trim: true, maxlength: 2000, default: "" },
  status: { type: String, enum: ["new", "contacted", "closed"], default: "new" }
}, { timestamps: true });

inquirySchema.index({ propertyId: 1, createdAt: -1 });
inquirySchema.index({ status: 1, createdAt: -1 });

export default mongoose.models.Inquiry || mongoose.model("Inquiry", inquirySchema);
