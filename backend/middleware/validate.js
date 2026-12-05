import mongoose from "mongoose";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function hasUnsafeKeys(value, depth = 0) {
  if (depth > 10 || value === null || typeof value !== "object") {
    return false;
  }

  if (Array.isArray(value)) {
    return value.some((item) => hasUnsafeKeys(item, depth + 1));
  }

  for (const key of Object.keys(value)) {
    if (key.startsWith("$") || key.includes(".") || FORBIDDEN_KEYS.has(key)) {
      return true;
    }
    if (hasUnsafeKeys(value[key], depth + 1)) {
      return true;
    }
  }

  return false;
}

export const sanitizeRequest = (req, res, next) => {
  if (
    hasUnsafeKeys(req.body) ||
    hasUnsafeKeys(req.query) ||
    hasUnsafeKeys(req.params)
  ) {
    return res.status(400).json({
      message: "Invalid request payload.",
    });
  }
  return next();
};

export const validateObjectIdParam = (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: "Invalid resource ID" });
  }
  return next();
};

export const validateRegister = (req, res, next) => {
  const { name, email, password } = req.body || {};

  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80) {
    return res.status(400).json({
      message: "Name must be between 2 and 80 characters.",
    });
  }

  if (
    typeof email !== "string" ||
    email.trim().length > 254 ||
    !EMAIL_REGEX.test(email.trim())
  ) {
    return res.status(400).json({
      message: "Please provide a valid email address.",
    });
  }

  if (typeof password !== "string" || password.length < 6 || password.length > 128) {
    return res.status(400).json({
      message: "Password must be between 6 and 128 characters.",
    });
  }

  req.body.name = name.trim();
  req.body.email = email.trim().toLowerCase();
  return next();
};

export const validateLogin = (req, res, next) => {
  const { email, password } = req.body || {};

  if (
    typeof email !== "string" ||
    email.trim().length > 254 ||
    !EMAIL_REGEX.test(email.trim())
  ) {
    return res.status(400).json({
      message: "Please provide a valid email address.",
    });
  }

  if (typeof password !== "string" || password.length === 0 || password.length > 128) {
    return res.status(400).json({
      message: "Password is required.",
    });
  }

  req.body.email = email.trim().toLowerCase();
  return next();
};

export const validatePost = (req, res, next) => {
  const { title, description, price } = req.body || {};

  if (typeof title !== "string" || title.trim().length === 0 || title.trim().length > 120) {
    return res.status(400).json({
      message: "Title is required and must be at most 120 characters.",
    });
  }

  if (
    typeof description !== "string" ||
    description.trim().length === 0 ||
    description.trim().length > 2000
  ) {
    return res.status(400).json({
      message: "Description is required and must be at most 2000 characters.",
    });
  }

  const numericPrice = Number(price);
  if (
    price === undefined ||
    price === null ||
    String(price).trim() === "" ||
    !Number.isFinite(numericPrice) ||
    numericPrice <= 0 ||
    numericPrice > 10000000
  ) {
    return res.status(400).json({
      message: "Price must be a valid positive number.",
    });
  }

  req.body.title = title.trim();
  req.body.description = description.trim();
  req.body.price = numericPrice;
  return next();
};

export const validatePostUpdate = (req, res, next) => {
  const { title, description, price } = req.body || {};
  const isPatch = req.method === "PATCH";

  const hasTitle = title !== undefined;
  const hasDescription = description !== undefined;
  const hasPrice = price !== undefined;
  const hasFile = Boolean(req.file);

  if (isPatch && !hasTitle && !hasDescription && !hasPrice && !hasFile) {
    return res.status(400).json({
      message: "Provide at least one field to update.",
    });
  }

  if (!isPatch || hasTitle) {
    if (typeof title !== "string" || title.trim().length === 0 || title.trim().length > 120) {
      return res.status(400).json({
        message: "Title is required and must be at most 120 characters.",
      });
    }
    req.body.title = title.trim();
  }

  if (!isPatch || hasDescription) {
    if (
      typeof description !== "string" ||
      description.trim().length === 0 ||
      description.trim().length > 2000
    ) {
      return res.status(400).json({
        message: "Description is required and must be at most 2000 characters.",
      });
    }
    req.body.description = description.trim();
  }

  if (!isPatch || hasPrice) {
    const numericPrice = Number(price);
    if (
      price === undefined ||
      price === null ||
      String(price).trim() === "" ||
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0 ||
      numericPrice > 10000000
    ) {
      return res.status(400).json({
        message: "Price must be a valid positive number.",
      });
    }
    req.body.price = numericPrice;
  }

  return next();
};

export const validateListing = (req, res, next) => {
  const { title, description, price, isLend } = req.body || {};

  if (typeof title !== "string" || title.trim().length === 0 || title.trim().length > 120) {
    return res.status(400).json({
      message: "Title is required and must be at most 120 characters.",
    });
  }

  if (description !== undefined && (typeof description !== "string" || description.trim().length > 2000)) {
    return res.status(400).json({
      message: "Description must be at most 2000 characters.",
    });
  }

  const numericPrice = Number(price);
  if (
    price === undefined ||
    price === null ||
    String(price).trim() === "" ||
    !Number.isFinite(numericPrice) ||
    numericPrice < 0 ||
    numericPrice > 10000000
  ) {
    return res.status(400).json({
      message: "Price must be a valid non-negative number.",
    });
  }

  if (isLend !== undefined && typeof isLend !== "boolean") {
    return res.status(400).json({
      message: "isLend must be a boolean.",
    });
  }

  req.body.title = title.trim();
  if (typeof description === "string") {
    req.body.description = description.trim();
  }
  req.body.price = numericPrice;
  return next();
};
