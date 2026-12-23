import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import authRoutes from "./routes/auth.js";
import propertyRoutes from "./routes/properties.js";
import adminRoutes from "./routes/admin.js";
import userRoutes from "./routes/users.js";
import inquiryRoutes from "./routes/inquiries.js";
import { configureRuntime } from "./config/runtime.js";
import { addDemoUser, getDemoUserByEmail } from "./data/demoUsers.js";

if (!process.env.NODE_ENV) process.env.NODE_ENV = "production";

const app = express();
const port = Number(process.env.PORT) || 4000;

function allowedOrigins(demoMode) {
  const configured = process.env.CLIENT_ORIGIN;
  const origins = configured ? configured.split(",").map((origin) => origin.trim()).filter(Boolean) : [];
  if (!origins.length && demoMode) return ["http://localhost:5173", "http://127.0.0.1:5173"];
  if (!origins.length) throw new Error("CLIENT_ORIGIN must be configured.");
  for (const origin of origins) {
    const parsed = new URL(origin);
    if (parsed.origin !== origin || (process.env.NODE_ENV === "production" && parsed.protocol !== "https:")) {
      throw new Error("CLIENT_ORIGIN must contain valid origins and use HTTPS in production.");
    }
    if (demoMode && !["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname)) {
      throw new Error("Local demo mode may only allow loopback client origins.");
    }
  }
  return origins;
}

async function start() {
  try {
    const demoMode = configureRuntime();
    const origins = allowedOrigins(demoMode);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be a valid TCP port.");
    if (demoMode) {
      const email = process.env.DEMO_ADMIN_EMAIL?.trim().toLowerCase();
      const password = process.env.DEMO_ADMIN_PASSWORD;
      if (Boolean(email) !== Boolean(password)) throw new Error("Configure both DEMO_ADMIN_EMAIL and DEMO_ADMIN_PASSWORD, or neither.");
      if (email && password) {
        if (Buffer.byteLength(password) < 12 || Buffer.byteLength(password) > 72) throw new Error("DEMO_ADMIN_PASSWORD must contain between 12 and 72 bytes.");
        if (!getDemoUserByEmail(email)) {
          addDemoUser({
            id: `demo-admin-${randomUUID()}`,
            name: process.env.DEMO_ADMIN_NAME?.trim() || "Local Admin",
            email,
            password: await bcrypt.hash(password, 12),
            role: "admin",
            savedProperties: []
          });
        }
      }
    } else {
      await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
      await Promise.all([
        mongoose.model("User").createIndexes(),
        mongoose.model("Property").createIndexes(),
        mongoose.model("Inquiry").createIndexes()
      ]);
    }

    app.disable("x-powered-by");
    app.use(helmet({ strictTransportSecurity: process.env.NODE_ENV === "production" }));
    app.use(cors({
      origin(origin, callback) {
        callback(null, !origin || origins.includes(origin));
      }
    }));
    app.use(express.json({ limit: "1mb" }));
    const authLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 12,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { message: "Too many account requests. Please try again later." }
    });
    const inquiryLimiter = rateLimit({
      windowMs: 10 * 60 * 1000,
      limit: 6,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { message: "Too many inquiries. Please wait before sending another." }
    });
    app.get("/api/health", (req, res) => {
      const databaseReady = demoMode || mongoose.connection.readyState === 1;
      return res.status(databaseReady ? 200 : 503).json({
        status: databaseReady ? "ok" : "unavailable",
        database: demoMode ? "demo" : databaseReady ? "connected" : "unavailable",
        mode: demoMode ? "local-demo" : "persistent"
      });
    });
    app.post("/api/auth/login", authLimiter);
    app.post("/api/auth/register", authLimiter);
    app.use("/api/auth", authRoutes);
    app.use("/api/properties", propertyRoutes);
    app.use("/api/admin", adminRoutes);
    app.use("/api/users", userRoutes);
    app.post("/api/inquiries", inquiryLimiter);
    app.use("/api/inquiries", inquiryRoutes);
    app.use((req, res) => res.status(404).json({ message: "That route does not exist." }));
    app.use((error, req, res, next) => {
      if (res.headersSent) return next(error);
      if (error?.code === 11000) return res.status(409).json({ message: "An account with this email already exists." });
      if (error?.name === "ValidationError" || error?.name === "CastError") {
        return res.status(400).json({ message: "Please check the submitted information." });
      }
      console.error("API request failed.", error?.name || "UnknownError", error?.code || "");
      return res.status(500).json({ message: "Something went wrong. Please try again." });
    });

    app.listen(port, process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1", () => {
      console.log(`BuildEstate API listening on port ${port} (${demoMode ? "local demo" : "MongoDB"}).`);
    });
  } catch (error) {
    console.error("API startup failed. Verify the environment, MongoDB connection, and security configuration.", error?.name || "");
    process.exitCode = 1;
  }
}

start();
