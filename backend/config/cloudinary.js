import crypto from "node:crypto";
import { v2 as cloudinary } from "cloudinary";

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim(),
  );
}

function configureCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    const err = new Error(
      "Image upload service is not configured on the server.",
    );
    err.status = 503;
    throw err;
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
}

export const cloudinaryService = {
  async uploadImageBuffer(buffer, { folder = "hostelmart/listings" } = {}) {
    configureCloudinary();

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          public_id: crypto.randomUUID(),
          resource_type: "image",
        },
        (error, result) => {
          if (error || !result?.secure_url || !result?.public_id) {
            console.error(
              "[cloudinary] Upload failed:",
              error?.message || "Invalid Cloudinary response",
            );
            const err = new Error("Failed to upload image. Please try again.");
            err.status = 502;
            return reject(err);
          }

          return resolve({
            secure_url: result.secure_url,
            public_id: result.public_id,
          });
        },
      );

      uploadStream.end(buffer);
    });
  },

  async deleteImage(publicId) {
    if (!publicId || typeof publicId !== "string") {
      return { ok: true };
    }

    if (!isCloudinaryConfigured()) {
      console.warn(
        `[cloudinary:reconcile] Skipping asset deletion for public_id="${publicId}" because Cloudinary credentials are not configured.`,
      );
      return { ok: false, publicId };
    }

    try {
      configureCloudinary();
      const result = await cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
        invalidate: true,
      });
      if (result?.result !== "ok" && result?.result !== "not found") {
        console.warn(
          `[cloudinary:reconcile] Unexpected destroy result="${result?.result}" for public_id="${publicId}".`,
        );
        return { ok: false, publicId };
      }
      return { ok: true, publicId };
    } catch (error) {
      console.warn(
        `[cloudinary:reconcile] Failed to delete asset public_id="${publicId}": ${
          error?.message || "Unknown error"
        }`,
      );
      return { ok: false, publicId };
    }
  },
};
