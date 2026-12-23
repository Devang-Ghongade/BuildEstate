import { Router } from "express";
import { z } from "zod";
import { authenticate, requireAdmin } from "../middleware/auth.js";
import { deleteProperty, getDashboardSummary, listProperties, updateApprovalStatus, updateProperty } from "../data/store.js";
import { isMongoReady } from "../data/store.js";
import { isDemoMode } from "../config/runtime.js";
import { updateSchema } from "./properties.js";

const router = Router();
router.use(authenticate, requireAdmin);

router.get("/summary", async (req, res, next) => {
  try {
    res.json({ summary: await getDashboardSummary() });
  } catch (error) {
    next(error);
  }
});

router.get("/properties", async (req, res, next) => {
  const parsed = z.object({ page: z.coerce.number().int().min(1).max(100000).optional() }).strict().safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ message: "Invalid property page." });
  try {
    const result = await listProperties({ page: parsed.data.page, pageSize: 24 }, true);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.patch("/properties/:id", async (req, res, next) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || "Please check the listing details." });
  if (!isMongoReady() && !isDemoMode()) return res.status(503).json({ message: "Listing updates are temporarily unavailable." });
  try {
    const property = await updateProperty(req.params.id, parsed.data, req.user, true);
    if (!property) return res.status(404).json({ message: "That property could not be found." });
    return res.json({ property });
  } catch (error) {
    return next(error);
  }
});

router.patch("/properties/:id/approval", async (req, res, next) => {
  const parsed = z.object({ status: z.enum(["pending", "approved", "rejected"]) }).strict().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Choose a valid approval status." });
  if (!isMongoReady() && !isDemoMode()) return res.status(503).json({ message: "Approval updates are temporarily unavailable." });
  try {
    const property = await updateApprovalStatus(req.params.id, parsed.data.status);
    if (!property) return res.status(404).json({ message: "That property could not be found." });
    return res.json({ property });
  } catch (error) {
    return next(error);
  }
});

router.delete("/properties/:id", async (req, res, next) => {
  try {
    const deleted = await deleteProperty(req.params.id, req.user, true);
    if (!deleted) return res.status(404).json({ message: "That property could not be found." });
    return res.json({ message: "Property removed." });
  } catch (error) {
    return next(error);
  }
});

export default router;
