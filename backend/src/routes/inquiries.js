import { Router } from "express";
import { z } from "zod";
import { authenticate, optionalAuthenticate, requireAdmin } from "../middleware/auth.js";
import { createInquiry, getProperty, listInquiries, updateInquiryStatus } from "../data/store.js";

const router = Router();
const inquirySchema = z.object({
  propertyId: z.string().trim().min(1).max(128),
  type: z.enum(["contact", "viewing"]),
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(254),
  phone: z.string().trim().regex(/^(?:\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid Indian mobile number."),
  message: z.string().trim().max(2000).optional().default("")
}).strict();
const statusSchema = z.object({ status: z.enum(["new", "contacted", "closed"]) }).strict();

router.post("/", optionalAuthenticate, async (req, res, next) => {
  const parsed = inquirySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || "Please check your inquiry details." });
  try {
    const property = await getProperty(parsed.data.propertyId);
    if (!property) return res.status(404).json({ message: "This property is not accepting inquiries." });
    const inquiry = await createInquiry(parsed.data, req.user || null);
    return res.status(201).json({ inquiry: { id: inquiry._id.toString(), status: inquiry.status } });
  } catch (error) {
    return next(error);
  }
});

router.get("/", authenticate, requireAdmin, async (req, res, next) => {
  try {
    return res.json({ inquiries: await listInquiries() });
  } catch (error) {
    return next(error);
  }
});

router.patch("/:id", authenticate, requireAdmin, async (req, res, next) => {
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Choose a valid inquiry status." });
  try {
    const inquiry = await updateInquiryStatus(req.params.id, parsed.data.status);
    if (!inquiry) return res.status(404).json({ message: "That inquiry could not be found." });
    return res.json({ inquiry });
  } catch (error) {
    return next(error);
  }
});

export default router;
