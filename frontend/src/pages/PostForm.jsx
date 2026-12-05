import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import Button from "../components/ui/Button";
import { Input, Textarea } from "../components/ui/Input";
import { useToast } from "../components/ui/toastContext";
import {
  AlertCircleIcon,
  CloseIcon,
  ImageIcon,
  UploadCloudIcon,
} from "../components/Icons";
import { createPost, getErrorMessage } from "../services/api";
import { getToken } from "../utils/auth";
import { formatPrice } from "../utils/format";
import { IMAGE_ACCEPT_ATTR, validateImageFile } from "../utils/imageValidation";

export default function PostForm() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    price: "",
    image: null,
  });
  const [previewUrl, setPreviewUrl] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      showToast("Please sign in to post an item.", "info");
      navigate("/login");
    }
  }, [navigate, showToast]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (name === "image") {
      const file = files?.[0] || null;
      if (previewUrl) URL.revokeObjectURL(previewUrl);

      if (file) {
        const validationError = validateImageFile(file);
        if (validationError) {
          setFormData((prev) => ({ ...prev, image: null }));
          setPreviewUrl(null);
          setFieldErrors((prev) => ({
            ...prev,
            image: validationError,
          }));
          e.target.value = "";
          return;
        }
        setFormData((prev) => ({ ...prev, image: file }));
        setPreviewUrl(URL.createObjectURL(file));
        setFieldErrors((prev) => ({ ...prev, image: "" }));
      } else {
        setFormData((prev) => ({ ...prev, image: null }));
        setPreviewUrl(null);
      }
      return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const clearImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setFormData((prev) => ({ ...prev, image: null }));
  };

  const validate = () => {
    const errors = {};
    if (!formData.title.trim()) {
      errors.title = "Item title is required.";
    }
    if (!formData.description.trim()) {
      errors.description = "Please add a short description of the item.";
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

    const token = getToken();
    if (!token) {
      showToast("Please sign in to post an item.", "error");
      navigate("/login");
      return;
    }

    if (!validate()) return;

    setSubmitting(true);
    try {
      await createPost(
        {
          title: formData.title.trim(),
          description: formData.description.trim(),
          price: formData.price,
          image: formData.image,
        },
        token,
      );
      showToast("Post created successfully!", "success");
      navigate("/posts");
    } catch (err) {
      setServerError(
        getErrorMessage(err, "Could not create your listing. Please try again."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-bold text-slate-900">
              Create a Listing
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Share item details and a clear photo so campus buyers can find it easily.
            </p>
          </div>
          <Link
            to="/posts"
            className="text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            Back to Marketplace
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Form Column */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-soft">
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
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
                placeholder="e.g., Casio fx-991EX Scientific Calculator"
                value={formData.title}
                error={fieldErrors.title}
                onChange={handleChange}
                required
              />

              <Textarea
                label="Description"
                name="description"
                rows={4}
                placeholder="Include condition, age, hostel block pickup info, or whether you're open to lending..."
                value={formData.description}
                error={fieldErrors.description}
                onChange={handleChange}
                required
              />

              <Input
                label="Price (₹)"
                type="number"
                name="price"
                min="1"
                step="1"
                placeholder="e.g., 650"
                hint="Enter the selling or lending fee in INR."
                value={formData.price}
                error={fieldErrors.price}
                onChange={handleChange}
                required
              />

              {/* Image Upload */}
              <div className="space-y-2">
                <label
                  htmlFor="listing-image"
                  className="block text-sm font-medium text-slate-700"
                >
                  Item photo{" "}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>

                {previewUrl ? (
                  <div className="relative rounded-2xl border border-slate-200 overflow-hidden bg-slate-100">
                    <img
                      src={previewUrl}
                      alt="Listing upload preview"
                      className="w-full h-56 object-cover"
                    />
                    <button
                      type="button"
                      onClick={clearImage}
                      aria-label="Remove selected image"
                      className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-900 transition-colors"
                    >
                      <CloseIcon className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="listing-image"
                    className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-8 text-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/30 transition-colors"
                  >
                    <UploadCloudIcon className="w-8 h-8 text-slate-400 mb-2" />
                    <span className="text-sm font-medium text-slate-700">
                      Click to upload an item photo
                    </span>
                    <span className="mt-1 text-xs text-slate-500">
                      JPEG, PNG, or WebP up to 5 MB
                    </span>
                    <input
                      id="listing-image"
                      type="file"
                      name="image"
                      accept={IMAGE_ACCEPT_ATTR}
                      onChange={handleChange}
                      className="sr-only"
                    />
                  </label>
                )}

                {fieldErrors.image && (
                  <p className="text-xs font-medium text-rose-600">
                    {fieldErrors.image}
                  </p>
                )}
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
                <Button
                  variant="outline"
                  onClick={() => navigate("/dashboard")}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button type="submit" size="lg" loading={submitting}>
                  {submitting ? "Publishing..." : "Publish Listing"}
                </Button>
              </div>
            </form>
          </div>

          {/* Live Preview Column */}
          <aside className="lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Live Card Preview
            </p>
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-soft">
              <div className="aspect-[4/3] bg-slate-100 flex items-center justify-center overflow-hidden">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-slate-400">
                    <ImageIcon className="w-8 h-8" />
                    <span className="text-xs">Photo preview appears here</span>
                  </div>
                )}
              </div>
              <div className="p-5 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-base font-semibold text-slate-900 line-clamp-1">
                    {formData.title.trim() || "Your item title"}
                  </h3>
                  <span className="font-display text-base font-bold text-slate-900 tabular-nums shrink-0">
                    {formData.price ? formatPrice(formData.price) : "₹0"}
                  </span>
                </div>
                <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed">
                  {formData.description.trim() ||
                    "Your item description, condition notes, and hostel pickup details will appear here."}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
              <h4 className="text-sm font-semibold text-slate-900">
                Tips for faster campus sales
              </h4>
              <ul className="text-xs text-slate-600 space-y-1.5 list-disc list-inside">
                <li>Use a clear photo taken in natural room light.</li>
                <li>Mention your hostel block or preferred handover spot.</li>
                <li>State item age and any accessories included.</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </Layout>
  );
}
