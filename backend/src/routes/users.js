import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { getSavedProperties, saveFavorite } from "../data/store.js";

const router = Router();
router.use(authenticate);

router.get("/me/favorites", async (req, res, next) => {
  try {
    res.json({ properties: await getSavedProperties(req.user) });
  } catch (error) {
    next(error);
  }
});

router.put("/me/favorites/:propertyId", async (req, res, next) => {
  try {
    const saved = await saveFavorite(req.user, req.params.propertyId, true);
    if (!saved) return res.status(404).json({ message: "That property is unavailable or your account could not be found." });
    return res.json({ saved: true });
  } catch (error) {
    return next(error);
  }
});

router.delete("/me/favorites/:propertyId", async (req, res, next) => {
  try {
    const saved = await saveFavorite(req.user, req.params.propertyId, false);
    if (!saved) return res.status(404).json({ message: "That property is unavailable or your account could not be found." });
    return res.json({ saved: false });
  } catch (error) {
    return next(error);
  }
});

export default router;
