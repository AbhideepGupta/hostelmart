import { useEffect, useState } from "react";
import { getErrorMessage, getImageUrl, updatePost } from "../services/api";
import { getToken } from "../utils/auth";
import { IMAGE_ACCEPT_ATTR, validateImageFile } from "../utils/imageValidation";
import { AlertCircleIcon, CloseIcon, UploadCloudIcon } from "./Icons";
import Button from "./ui/Button";
import { Input, Textarea } from "./ui/Input";
import { Modal } from "./ui/Modal";
import { useToast } from "./ui/toastContext";

export default function EditListingModal({ post, open, onClose, onUpdated }) {
  const { showToast } = useToast();

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    price: "",
    image: null,
  });
  const [objectPreview, setObjectPreview] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && post) {
      setFormData({
        title: post.title || "",
        description: post.description || "",
        price: post.price !== undefined && post.price !== null ? String(post.price) : "",
        image: null,
      });
      setFieldErrors({});
      setServerError("");
      setObjectPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    }
  }, [open, post]);

  useEffect(() => {
    return () => {
      if (objectPreview) URL.revokeObjectURL(objectPreview);
    };
  }, [objectPreview]);

  if (!post) return null;

  const existingImageUrl = getImageUrl(post.image);
  const displayPreview = objectPreview || existingImageUrl;

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (name === "image") {
      const file = files?.[0] || null;
      if (objectPreview) URL.revokeObjectURL(objectPreview);

      if (file) {
        const validationError = validateImageFile(file);
        if (validationError) {
          setFormData((prev) => ({ ...prev, image: null }));
          setObjectPreview(null);
          setFieldErrors((prev) => ({
            ...prev,
            image: validationError,
          }));
          e.target.value = "";
          return;
        }
        setFormData((prev) => ({ ...prev, image: file }));
        setObjectPreview(URL.createObjectURL(file));
        setFieldErrors((prev) => ({ ...prev, image: "" }));
      } else {
        setFormData((prev) => ({ ...prev, image: null }));
        setObjectPreview(null);
      }
      return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const clearNewImage = () => {
    if (objectPreview) URL.revokeObjectURL(objectPreview);
    setObjectPreview(null);
    setFormData((prev) => ({ ...prev, image: null }));
  };

  const validate = () => {
    const errors = {};
    if (!formData.title.trim()) {
      errors.title = "Item title is required.";
    } else if (formData.title.trim().length > 120) {
      errors.title = "Title must be at most 120 characters.";
    }

    if (!formData.description.trim()) {
      errors.description = "Description is required.";
    } else if (formData.description.trim().length > 2000) {
      errors.description = "Description must be at most 2000 characters.";
    }

    const numericPrice = Number(formData.price);
    if (formData.price === "" || Number.isNaN(numericPrice)) {
      errors.price = "Please enter a valid price.";
    } else if (numericPrice <= 0) {
      errors.price = "Price must be greater than ₹0.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    if (!validate()) return;

    const token = getToken();
    if (!token) {
      setServerError("Session expired. Please sign in again.");
      return;
    }

    setSubmitting(true);
    try {
      const updated = await updatePost(
        post._id,
        {
          title: formData.title.trim(),
          description: formData.description.trim(),
          price: Number(formData.price),
          image: formData.image,
        },
        token,
      );
      showToast("Listing updated successfully.", "success");
      onUpdated?.(updated);
      onClose();
    } catch (err) {
      setServerError(
        getErrorMessage(err, "Failed to update listing. Please try again."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !submitting && onClose()}
      title="Edit Listing"
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
          >
            <AlertCircleIcon className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
            <span>{serverError}</span>
          </div>
        )}

        <Input
          label="Item title"
          type="text"
          name="title"
          value={formData.title}
          error={fieldErrors.title}
          onChange={handleChange}
          disabled={submitting}
          required
        />

        <Textarea
          label="Description"
          name="description"
          rows={4}
          value={formData.description}
          error={fieldErrors.description}
          onChange={handleChange}
          disabled={submitting}
          required
        />

        <Input
          label="Price (₹)"
          type="number"
          name="price"
          min="1"
          step="1"
          value={formData.price}
          error={fieldErrors.price}
          onChange={handleChange}
          disabled={submitting}
          required
        />

        <div className="space-y-2">
          <label
            htmlFor="edit-listing-image"
            className="block text-sm font-medium text-slate-700"
          >
            Replace photo{" "}
            <span className="font-normal text-slate-400">(optional)</span>
          </label>

          {displayPreview && (
            <div className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-100">
              <img
                src={displayPreview}
                alt="Listing preview"
                className="w-full h-44 object-cover"
              />
              {objectPreview && (
                <button
                  type="button"
                  onClick={clearNewImage}
                  disabled={submitting}
                  className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-900"
                >
                  <CloseIcon className="w-3.5 h-3.5" />
                  Revert photo
                </button>
              )}
            </div>
          )}

          <label
            htmlFor="edit-listing-image"
            className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-700 cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/40 transition-colors"
          >
            <UploadCloudIcon className="w-4 h-4 text-slate-400" />
            <span>{displayPreview ? "Choose a different photo (max 5 MB)" : "Upload JPEG, PNG, or WebP (max 5 MB)"}</span>
            <input
              id="edit-listing-image"
              type="file"
              name="image"
              accept={IMAGE_ACCEPT_ATTR}
              onChange={handleChange}
              disabled={submitting}
              className="sr-only"
            />
          </label>

          {fieldErrors.image && (
            <p className="text-xs font-medium text-rose-600">{fieldErrors.image}</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {submitting ? "Saving changes..." : "Save changes"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
