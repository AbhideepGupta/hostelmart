const DEFAULT_DEV_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
  "http://localhost:4173",
];

export function validateEnv() {
  const missing = [];

  if (!process.env.MONGODB_URL || !process.env.MONGODB_URL.trim()) {
    missing.push("MONGODB_URL");
  }

  if (!process.env.JWT_SECRET || !process.env.JWT_SECRET.trim()) {
    missing.push("JWT_SECRET");
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(", ")}. Copy backend/.env.example to backend/.env and configure valid values.`,
    );
  }

  const mongoUrl = process.env.MONGODB_URL.trim();
  if (!mongoUrl.startsWith("mongodb://") && !mongoUrl.startsWith("mongodb+srv://")) {
    throw new Error(
      "Invalid MONGODB_URL format. Expected a connection string starting with mongodb:// or mongodb+srv://.",
    );
  }

  if (process.env.JWT_SECRET.trim().length < 32) {
    console.warn(
      "[security] JWT_SECRET is shorter than 32 characters. Use a high-entropy 32+ character secret in production.",
    );
  }
}

export function getAllowedOrigins() {
  const rawOrigins = [
    process.env.CORS_ORIGINS,
    process.env.CLIENT_URL,
  ]
    .filter(Boolean)
    .join(",");

  const configured = rawOrigins
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  if (process.env.NODE_ENV === "production") {
    return configured;
  }

  return Array.from(new Set([...DEFAULT_DEV_ORIGINS, ...configured]));
}
