const express = require("express");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const {
  getVideoFeed,
  searchVideos,
  getVideoById,
} = require("../controllers/video.controller");

const router = express.Router();

const optionalProtect = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    try {
      const token = authHeader.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = { id: decoded.id || decoded.userId, role: decoded.role };
    } catch {
      // Invalid or expired token -> continue as guest
    }
  }
  next();
};

const searchLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30,
  message: {
    success: false,
    message: "Too many search requests. Please wait a few minutes.",
  },
});

router.get("/feed", optionalProtect, getVideoFeed);
router.get("/search", searchLimiter, searchVideos);
router.get("/:youtubeVideoId", getVideoById);

module.exports = router;