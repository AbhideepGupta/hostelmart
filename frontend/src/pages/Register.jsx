import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import Button from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useToast } from "../components/ui/toastContext";
import {
  AlertCircleIcon,
  BrandMark,
  CheckCircleIcon,
} from "../components/Icons";
import { getErrorMessage, registerUser } from "../services/api";

export default function Register() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validate = () => {
    const errors = {};
    if (!formData.name.trim()) {
      errors.name = "Full name is required.";
    } else if (formData.name.trim().length < 2) {
      errors.name = "Name must be at least 2 characters.";
    }

    const trimmedEmail = formData.email.trim();
    if (!trimmedEmail) {
      errors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address.";
    }

    if (!formData.password) {
      errors.password = "Password is required.";
    } else if (formData.password.length < 6) {
      errors.password = "Use at least 6 characters for your password.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    setSuccessMessage("");

    if (!validate()) return;

    setSubmitting(true);
    try {
      await registerUser({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });
      setSuccessMessage("Account created! Redirecting you to sign in...");
      showToast("Registration successful! Please sign in.", "success");
      setTimeout(() => {
        navigate("/login");
      }, 1200);
    } catch (err) {
      setServerError(
        getErrorMessage(err, "Registration failed. Please try again."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout showFooter={false}>
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center">
              <BrandMark className="w-11 h-11" />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Create your account
            </h1>
            <p className="text-sm text-slate-600">
              Join your hostel community to buy, sell, and lend items on campus.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-soft">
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

              {successMessage && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-700"
                >
                  <CheckCircleIcon className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600" />
                  <span>{successMessage}</span>
                </div>
              )}

              <Input
                label="Full name"
                type="text"
                name="name"
                autoComplete="name"
                placeholder="Aarav Sharma"
                value={formData.name}
                error={fieldErrors.name}
                onChange={handleChange}
                required
              />

              <Input
                label="Email address"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@campus.edu"
                value={formData.email}
                error={fieldErrors.email}
                onChange={handleChange}
                required
              />

              <Input
                label="Password"
                type="password"
                name="password"
                autoComplete="new-password"
                placeholder="Create a password"
                hint="Minimum 6 characters."
                value={formData.password}
                error={fieldErrors.password}
                onChange={handleChange}
                required
              />

              <Button
                type="submit"
                size="lg"
                loading={submitting}
                disabled={Boolean(successMessage)}
                className="w-full"
              >
                {submitting ? "Creating account..." : "Create account"}
              </Button>
            </form>
          </div>

          <p className="text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
            >
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </Layout>
  );
}
