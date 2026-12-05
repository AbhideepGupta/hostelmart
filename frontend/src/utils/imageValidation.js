export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const IMAGE_ACCEPT_ATTR = "image/jpeg,image/png,image/webp";

export function validateImageFile(file) {
  if (!file) return "";

  if (!ALLOWED_IMAGE_TYPES.includes((file.type || "").toLowerCase())) {
    return "Unsupported format. Please select a JPEG, PNG, or WebP image.";
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return "Image is too large. Maximum allowed size is 5 MB.";
  }

  return "";
}
