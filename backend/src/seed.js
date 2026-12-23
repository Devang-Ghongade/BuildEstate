import "dotenv/config";
import mongoose from "mongoose";
import Property from "./models/Property.js";
import { seedProperties } from "./data/seedProperties.js";

if (process.env.NODE_ENV !== "development" || !process.env.MONGODB_URI) {
  console.error("Demo seeding is allowed only with NODE_ENV=development and an explicit MONGODB_URI.");
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  if (await Property.countDocuments() > 0) {
    console.log("The target already contains properties; no records were changed.");
  } else {
    await Property.insertMany(seedProperties.map((property) => ({ ...property, approvalStatus: "approved" })));
    console.log(`Inserted ${seedProperties.length} demo properties into the empty development database.`);
  }
} catch (error) {
  console.error("Seeding failed.", error?.name || "UnknownError");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
