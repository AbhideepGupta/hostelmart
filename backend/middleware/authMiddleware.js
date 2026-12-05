import jwt from "jsonwebtoken";
import User from "../model/user.model.js";

const BEARER_REGEX = /^Bearer\s+(\S+)$/i;

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const match = typeof authHeader === "string" ? BEARER_REGEX.exec(authHeader.trim()) : null;

  if (!match) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }

  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    return res.status(500).json({ message: "Authentication service misconfigured" });
  }

  const token = match[1];

  try {
    const decoded = jwt.verify(token, secret, { algorithms: ["HS256"] });

    if (!decoded?.id) {
      return res.status(401).json({ message: "Not authorized, token failed" });
    }

    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return res.status(401).json({ message: "Not authorized, user not found" });
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Not authorized, token expired" });
    }
    return res.status(401).json({ message: "Not authorized, token failed" });
  }
};

export default protect;
