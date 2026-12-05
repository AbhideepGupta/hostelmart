import Post from "../model/post.model.js";
import { cloudinaryService } from "../config/cloudinary.js";

export const createPost = async (req, res, next) => {
  let uploadedImage = null;

  try {
    const { title, description, price } = req.body;

    if (req.file?.buffer) {
      uploadedImage = await cloudinaryService.uploadImageBuffer(req.file.buffer);
      req.file.buffer = undefined;
    }

    const post = new Post({
      title,
      description,
      price,
      postedBy: req.user._id,
      image: uploadedImage?.secure_url,
      imagePublicId: uploadedImage?.public_id,
    });

    await post.save();
    return res.status(201).json(post);
  } catch (error) {
    if (uploadedImage?.public_id) {
      await cloudinaryService.deleteImage(uploadedImage.public_id);
    }
    return next(error);
  }
};

export const getPosts = async (req, res, next) => {
  try {
    // Public feed exposes only seller display name and _id, never email or private fields
    const posts = await Post.find()
      .sort({ createdAt: -1 })
      .populate("postedBy", "name");
    return res.status(200).json(posts);
  } catch (error) {
    return next(error);
  }
};

export const getMyPosts = async (req, res, next) => {
  try {
    const posts = await Post.find({ postedBy: req.user._id }).sort({
      createdAt: -1,
    });
    return res.status(200).json(posts);
  } catch (error) {
    return next(error);
  }
};

export const updatePost = async (req, res, next) => {
  let uploadedImage = null;

  try {
    const existingPost = await Post.findById(req.params.id);

    if (!existingPost) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (existingPost.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to edit this post" });
    }

    // Upload replacement image only after authorization succeeds
    if (req.file?.buffer) {
      uploadedImage = await cloudinaryService.uploadImageBuffer(req.file.buffer);
      req.file.buffer = undefined;
    }

    // Explicit allowlist: never permit postedBy or owner modification
    const updates = {};
    if (req.body.title !== undefined) updates.title = req.body.title;
    if (req.body.description !== undefined) updates.description = req.body.description;
    if (req.body.price !== undefined) updates.price = req.body.price;
    if (uploadedImage) {
      updates.image = uploadedImage.secure_url;
      updates.imagePublicId = uploadedImage.public_id;
    }

    const updatedPost = await Post.findOneAndUpdate(
      { _id: req.params.id, postedBy: req.user._id },
      { $set: updates },
      { new: true, runValidators: true },
    );

    if (!updatedPost) {
      if (uploadedImage?.public_id) {
        await cloudinaryService.deleteImage(uploadedImage.public_id);
      }
      return res.status(404).json({ message: "Post not found" });
    }

    // Clean up old Cloudinary asset only after database update succeeds
    if (
      uploadedImage &&
      existingPost.imagePublicId &&
      existingPost.imagePublicId !== uploadedImage.public_id
    ) {
      await cloudinaryService.deleteImage(existingPost.imagePublicId);
    }

    return res.status(200).json(updatedPost);
  } catch (error) {
    if (uploadedImage?.public_id) {
      await cloudinaryService.deleteImage(uploadedImage.public_id);
    }
    return next(error);
  }
};

export const deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to delete this post" });
    }

    const publicIdToDelete = post.imagePublicId;
    const deleted = await Post.findOneAndDelete({
      _id: req.params.id,
      postedBy: req.user._id,
    });

    if (!deleted) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (publicIdToDelete) {
      await cloudinaryService.deleteImage(publicIdToDelete);
    }

    return res.status(200).json({ message: "Post deleted successfully" });
  } catch (error) {
    return next(error);
  }
};
