import { Router } from "express";
import { z } from "zod";
import { authenticate, isCurrentAdmin, optionalAuthenticate } from "../middleware/auth.js";
import {
  createProperty,
  deleteProperty,
  getProperty,
  getUserProperties,
  listProperties,
  updateProperty
} from "../data/store.js";
import { isMongoReady } from "../data/store.js";
import { isDemoMode } from "../config/runtime.js";

const router = Router();
const imageUrl = z.string().url().refine((value) => new URL(value).protocol === "https:", "Images must use HTTPS.");
const propertySchema = z.object({
  title: z.string().trim().min(4).max(120),
  address: z.string().trim().min(4).max(240),
  city: z.string().trim().min(2).max(80),
  locality: z.string().trim().max(100).optional().default(""),
  price: z.coerce.number().finite().positive().max(100000000000),
  bedrooms: z.coerce.number().int().min(0).max(30),
  bathrooms: z.coerce.number().int().min(0).max(30),
  area: z.coerce.number().finite().positive().max(10000000),
  propertyType: z.enum(["Apartment", "Villa", "Independent house", "Plot"]),
  status: z.enum(["For sale", "For rent"]).default("For sale"),
  description: z.string().trim().max(3000).optional().default(""),
  image: imageUrl,
  images: z.array(imageUrl).max(12).optional().default([]),
  amenities: z.array(z.string().trim().min(1).max(60)).max(30).optional().default([])
}).strict();
const updateSchema = propertySchema.partial().strict().refine((data) => Object.keys(data).length > 0, "Provide at least one field to update.");
const filtersSchema = z.object({
  city: z.string().trim().max(100).optional(),
  type: z.enum(["Apartment", "Villa", "Independent house", "Plot"]).optional(),
  bedrooms: z.coerce.number().int().min(0).max(30).optional(),
  minPrice: z.coerce.number().finite().min(0).max(100000000000).optional(),
  maxPrice: z.coerce.number().finite().min(0).max(100000000000).optional(),
  search: z.string().trim().max(120).optional(),
  sort: z.enum(["price-asc", "price-desc"]).optional(),
  page: z.coerce.number().int().min(1).max(100000).optional(),
  pageSize: z.coerce.number().int().min(1).max(48).optional()
}).strict();

router.get("/", async (req, res, next) => {
  const parsed = filtersSchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ message: "One or more property filters are invalid." });
  if (parsed.data.minPrice !== undefined && parsed.data.maxPrice !== undefined && parsed.data.minPrice > parsed.data.maxPrice) {
    return res.status(400).json({ message: "Minimum price cannot be higher than maximum price." });
  }
  if (!isMongoReady() && !isDemoMode()) return res.status(503).json({ message: "Property search is temporarily unavailable." });
  try {
    return res.json(await listProperties(parsed.data));
  } catch (error) {
    return next(error);
  }
});

router.get("/mine", authenticate, async (req, res, next) => {
  if (!isMongoReady() && !isDemoMode()) return res.status(503).json({ message: "Your listings are temporarily unavailable." });
  try {
    return res.json({ properties: await getUserProperties(req.user) });
  } catch (error) {
    return next(error);
  }
});

router.post("/", authenticate, async (req, res, next) => {
  const parsed = propertySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || "Please check your listing details." });
  if (!isMongoReady() && !isDemoMode()) return res.status(503).json({ message: "Listing creation is temporarily unavailable." });
  try {
    const data = { ...parsed.data, images: parsed.data.images.length ? parsed.data.images : [parsed.data.image] };
    const property = await createProperty(data, req.user);
    return res.status(201).json({ property });
  } catch (error) {
    return next(error);
  }
});

router.get("/:id", optionalAuthenticate, async (req, res, next) => {
  if (!isMongoReady() && !isDemoMode()) return res.status(503).json({ message: "Property details are temporarily unavailable." });
  try {
    const property = await getProperty(req.params.id, true);
    if (!property) return res.status(404).json({ message: "We couldn't find that property." });
    const isPublic = !property.approvalStatus || property.approvalStatus === "approved";
    const isOwner = String(property.owner || "") === req.user?.id;
    const isAdmin = req.user?.role === "admin" && await isCurrentAdmin(req.user);
    if (!isPublic && !isOwner && !isAdmin) return res.status(404).json({ message: "We couldn't find that property." });
    return res.json({ property });
  } catch (error) {
    return next(error);
  }
});

router.patch("/:id", authenticate, async (req, res, next) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || "Please check the listing details." });
  if (!isMongoReady() && !isDemoMode()) return res.status(503).json({ message: "Listing updates are temporarily unavailable." });
  try {
    const property = await updateProperty(req.params.id, parsed.data, req.user);
    if (!property) return res.status(404).json({ message: "That listing was not found or is not yours to edit." });
    return res.json({ property });
  } catch (error) {
    return next(error);
  }
});

router.delete("/:id", authenticate, async (req, res, next) => {
  if (!isMongoReady() && !isDemoMode()) return res.status(503).json({ message: "Listing updates are temporarily unavailable." });
  try {
    const deleted = await deleteProperty(req.params.id, req.user);
    if (!deleted) return res.status(404).json({ message: "That listing was not found or is not yours to delete." });
    return res.json({ message: "Your listing was removed." });
  } catch (error) {
    return next(error);
  }
});

export { propertySchema, updateSchema };
export default router;
