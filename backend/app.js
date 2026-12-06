import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import userRoutes from "./routes/userRoutes.js";
import listingRoutes from "./routes/listingRoutes.js";
import postRoutes from "./routes/postRouter.js";
import { getAllowedOrigins } from "./config/env.js";
import { ensureUploadDir, UPLOAD_DIR } from "./middleware/upload.js";
import { sanitizeRequest } from "./middleware/validate.js";
import { errorHandler, notFoundHandler } from "./middleware/errorMiddleware.js";

export function createApp({ authLimiter } = {}) {
  const app = express();

  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(
    helmet({
      // Allow cross-origin <img> loading of /uploads from frontend origins
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  const allowedOrigins = getAllowedOrigins();
  const corsOptions = {
    origin(origin, callback) {
      if (!origin) {
        return callback(null, true);
      }
      const normalized = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
    optionsSuccessStatus: 204,
  };

  app.use(cors(corsOptions));
  app.options("/{*splat}", cors(corsOptions));

  app.use(express.json({ limit: "16kb" }));
  app.use(express.urlencoded({ extended: false, limit: "16kb" }));
  app.use(sanitizeRequest);

  ensureUploadDir();
  app.use(
    "/uploads",
    express.static(UPLOAD_DIR, {
      index: false,
      dotfiles: "deny",
      setHeaders(res) {
        res.setHeader("X-Content-Type-Options", "nosniff");
      },
    }),
  );

  if (authLimiter) {
    app.use("/api/users/login", authLimiter);
    app.use("/api/users/register", authLimiter);
  }

  // API Routes (exact paths preserved)
  app.use("/api/users", userRoutes);
  app.use("/api/listings", listingRoutes);
  app.use("/api/posts", postRoutes);

  app.get("/api/health", (req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    res.status(dbReady ? 200 : 503).json({
      status: dbReady ? "ok" : "degraded",
      database: dbReady ? "connected" : "disconnected",
    });
  });

  app.get("/", (req, res) => {
    res.send("yo yo server is running");
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
