import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import { isMongoReady } from "../data/store.js";
import { isDemoMode } from "../config/runtime.js";

export function authenticate(req, res, next) {
  const token = req.headers.authorization?.match(/^Bearer\s+([^\s]+)$/i)?.[1];
  if (!token) return res.status(401).json({ message: "Please sign in to continue." });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: "buildestate-api",
      audience: "buildestate-web"
    });
    if (typeof payload !== "object" || typeof payload.sub !== "string" || !["user", "admin"].includes(payload.role)) {
      return res.status(401).json({ message: "Your session is invalid. Please sign in again." });
    }
    req.user = { id: payload.sub, name: payload.name, email: payload.email, role: payload.role };
    return next();
  } catch {
    return res.status(401).json({ message: "Your session has expired. Please sign in again." });
  }
}

export function optionalAuthenticate(req, res, next) {
  if (!req.headers.authorization) return next();
  return authenticate(req, res, next);
}

export async function requireAdmin(req, res, next) {
  try {
    if (!await isCurrentAdmin(req.user)) return res.status(403).json({ message: "Admin access is required." });
    return next();
  } catch (error) {
    return next(error);
  }
}

export async function isCurrentAdmin(user) {
  if (isDemoMode()) {
    return user?.role === "admin";
  }
  if (!isMongoReady() || !mongoose.isValidObjectId(user?.id)) return false;
  const record = await User.findById(user.id).select("role").lean();
  return record?.role === "admin";
}
