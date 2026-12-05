import express from "express";
import protect from "../middleware/authMiddleware.js";
import upload, { validateUploadedImage } from "../middleware/upload.js";
import {
  sanitizeRequest,
  validateObjectIdParam,
  validatePost,
  validatePostUpdate,
} from "../middleware/validate.js";
import {
  createPost,
  getPosts,
  getMyPosts,
  updatePost,
  deletePost,
} from "../controllers/postController.js";

const router = express.Router();

router.get("/", getPosts);

router.post(
  "/",
  protect,
  upload.single("image"),
  sanitizeRequest,
  validatePost,
  validateUploadedImage,
  createPost,
);

router.get("/myposts", protect, getMyPosts);

router.put(
  "/:id",
  protect,
  validateObjectIdParam,
  upload.single("image"),
  sanitizeRequest,
  validatePostUpdate,
  validateUploadedImage,
  updatePost,
);

router.patch(
  "/:id",
  protect,
  validateObjectIdParam,
  upload.single("image"),
  sanitizeRequest,
  validatePostUpdate,
  validateUploadedImage,
  updatePost,
);

router.delete("/:id", protect, validateObjectIdParam, deletePost);

export default router;
