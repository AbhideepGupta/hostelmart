import express from "express";
import protect from "../middleware/authMiddleware.js";
import {
  validateListing,
  validateObjectIdParam,
} from "../middleware/validate.js";
import {
  createListing,
  getListings,
  deleteListing,
} from "../controllers/listingController.js";

const router = express.Router();

router.post("/", protect, validateListing, createListing);
router.get("/", getListings);
router.delete("/:id", protect, validateObjectIdParam, deleteListing);

export default router;
