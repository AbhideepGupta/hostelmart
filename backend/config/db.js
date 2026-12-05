import mongoose from "mongoose";

let listenersRegistered = false;

const connectdb = async () => {
  const mongoUrl = process.env.MONGODB_URL?.trim();

  if (!mongoUrl) {
    throw new Error(
      "MONGODB_URL is not configured. Set MONGODB_URL in your environment or backend/.env file.",
    );
  }

  // Prevent query selector/operator injection across Mongoose filters
  mongoose.set("sanitizeFilter", true);

  if (!listenersRegistered) {
    mongoose.connection.on("error", (err) => {
      console.error("[db] MongoDB runtime connection error:", err.name || "DatabaseError");
    });

    mongoose.connection.on("disconnected", () => {
      console.warn("[db] MongoDB connection lost.");
    });

    listenersRegistered = true;
  }

  await mongoose.connect(mongoUrl, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log("[db] MongoDB connected");
};

export default connectdb;
