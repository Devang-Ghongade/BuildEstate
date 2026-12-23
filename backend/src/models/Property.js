import mongoose from "mongoose";

const propertySchema = new mongoose.Schema({
  _id: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  address: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true, index: true },
  locality: { type: String, default: "" },
  price: { type: Number, required: true, min: 1 },
  bedrooms: { type: Number, required: true, min: 0 },
  bathrooms: { type: Number, required: true, min: 0 },
  area: { type: Number, required: true, min: 1 },
  propertyType: { type: String, enum: ["Apartment", "Villa", "Independent house", "Plot"], default: "Apartment" },
  status: { type: String, enum: ["For sale", "For rent"], default: "For sale" },
  approvalStatus: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", index: true },
  featured: { type: Boolean, default: false },
  description: { type: String, default: "" },
  image: { type: String, required: true },
  images: [{ type: String }],
  amenities: [{ type: String }],
  listedBy: { type: String, default: "BuildEstate" },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true }
}, { timestamps: true });

propertySchema.index({ title: "text", city: "text", locality: "text", address: "text" });
propertySchema.index({ createdAt: -1 });

export default mongoose.models.Property || mongoose.model("Property", propertySchema);
