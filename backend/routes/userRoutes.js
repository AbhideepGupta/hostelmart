import express from "express";
import rateLimit from "express-rate-limit";
import { registerUser, loginUser } from "../controllers/userController.js";
import protect from "../middleware/authMiddleware.js";
import { validateLogin, validateRegister } from "../middleware/validate.js";

const router = express.Router();

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: {
    message: "Too many authentication attempts. Please try again later.",
  },
});

router.post("/register", authRateLimiter, validateRegister, registerUser);
router.post("/login", authRateLimiter, validateLogin, loginUser);

router.get("/dashboard", protect, (req, res) => {
  res.json({
    message: "Welcome to your dashboard 🎉",
    user: req.user,
  });
});

export default router;
