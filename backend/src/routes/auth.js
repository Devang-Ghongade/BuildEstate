import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import User from "../models/User.js";
import { authenticate } from "../middleware/auth.js";
import { isMongoReady } from "../data/store.js";
import { isDemoMode } from "../config/runtime.js";
import { addDemoUser, getDemoUserByEmail } from "../data/demoUsers.js";

const router = Router();
const emailSchema = z.string().trim().toLowerCase().email().max(254);
const passwordSchema = z.string().min(8).max(72).refine((value) => Buffer.byteLength(value) <= 72, "Password is too long.");
const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: emailSchema,
  password: passwordSchema
}).strict();
const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(72) }).strict();

router.post("/register", async (req, res, next) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || "Please check your registration details." });
  if (!isMongoReady() && !isDemoMode()) return res.status(503).json({ message: "Registration is temporarily unavailable." });

  try {
    const { name, email, password } = parsed.data;
    if (isMongoReady()) {
      if (await User.exists({ email })) return res.status(409).json({ message: "An account with this email already exists." });
      const user = await User.create({ name, email, password: await bcrypt.hash(password, 12) });
      return res.status(201).json(authPayload(user));
    }

    if (getDemoUserByEmail(email)) return res.status(409).json({ message: "An account with this email already exists." });
    const user = { id: `user-${randomUUID()}`, name, email, password: await bcrypt.hash(password, 12), role: "user", savedProperties: [] };
    addDemoUser(user);
    return res.status(201).json(authPayload(user));
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ message: "An account with this email already exists." });
    return next(error);
  }
});

router.post("/login", async (req, res, next) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Enter a valid email address and password." });
  if (!isMongoReady() && !isDemoMode()) return res.status(503).json({ message: "Sign in is temporarily unavailable." });

  try {
    const { email, password } = parsed.data;
    if (isMongoReady()) {
      const user = await User.findOne({ email }).select("+password");
      if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ message: "That email and password combination doesn't look right." });
      }
      return res.json(authPayload(user));
    }

    const user = getDemoUserByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "That email and password combination doesn't look right." });
    }
    return res.json(authPayload(user));
  } catch (error) {
    return next(error);
  }
});

router.get("/me", authenticate, async (req, res, next) => {
  try {
    if (isMongoReady()) {
      const user = await User.findById(req.user.id).select("name email role").lean();
      if (!user) return res.status(401).json({ message: "Your account is no longer available." });
      return res.json({ user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role || "user" } });
    }
    if (isDemoMode()) {
      const user = getDemoUserByEmail(req.user.email);
      if (!user) return res.status(401).json({ message: "Your account is no longer available." });
      return res.json({ user: publicUser(user) });
    }
    return res.status(503).json({ message: "The account service is temporarily unavailable." });
  } catch (error) {
    return next(error);
  }
});

function publicUser(user) {
  return { id: user.id || user._id.toString(), name: user.name, email: user.email, role: user.role || "user" };
}

function authPayload(user) {
  const profile = publicUser(user);
  const token = jwt.sign(
    { name: profile.name, email: profile.email, role: profile.role },
    process.env.JWT_SECRET,
    {
      subject: profile.id,
      expiresIn: "12h",
      algorithm: "HS256",
      issuer: "buildestate-api",
      audience: "buildestate-web"
    }
  );
  return { token, user: profile };
}

export default router;
