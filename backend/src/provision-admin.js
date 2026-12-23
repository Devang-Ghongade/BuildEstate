import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "./models/User.js";

if (!process.env.MONGODB_URI || !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  console.error("Set MONGODB_URI, ADMIN_EMAIL, and ADMIN_PASSWORD to provision an administrator.");
  process.exit(1);
}
if (Buffer.byteLength(process.env.ADMIN_PASSWORD) < 12 || Buffer.byteLength(process.env.ADMIN_PASSWORD) > 72) {
  console.error("ADMIN_PASSWORD must contain between 12 and 72 bytes.");
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email }).select("role");
  if (existing) {
    if (existing.role !== "admin") {
      existing.role = "admin";
      await existing.save();
    }
    console.log("The selected account now has administrator access. Its password was not changed.");
  } else {
    await User.create({
      name: process.env.ADMIN_NAME?.trim() || "BuildEstate Admin",
      email,
      password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12),
      role: "admin"
    });
    console.log("Administrator account created.");
  }
} catch (error) {
  console.error("Administrator provisioning failed.", error?.name || "UnknownError");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
