import dotenv from "dotenv";
import mongoose from "mongoose";
import connectdb from "./config/db.js";
import { validateEnv } from "./config/env.js";
import { createApp } from "./app.js";

dotenv.config();

const port = process.env.PORT || 6000;

async function startServer() {
  try {
    validateEnv();
    await connectdb();

    const app = createApp();
    const server = app.listen(port, "0.0.0.0", () => {
      console.log(`server running at port ${port}`);
    });

    const shutdown = async (signal) => {
      console.log(`[server] Received ${signal}, shutting down gracefully...`);
      server.close(async () => {
        try {
          await mongoose.connection.close();
        } finally {
          process.exit(0);
        }
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error(`[startup] Failed to start server: ${error.message}`);
    process.exit(1);
  }
}

startServer();
