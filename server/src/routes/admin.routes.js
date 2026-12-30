const express = require("express");
const { protect } = require("../middleware/auth.middleware");
const AppError = require("../utils/AppError");
const {
  getAdminStats,
  getChannels,
  updateChannelStatus,
  getKeywords,
  createKeyword,
  toggleKeyword,
  deleteKeyword,
  getAdminVideos,
  updateVideoModeration,
} = require("../controllers/admin.controller");

const router = express.Router();

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "ADMIN") {
    return next(new AppError("Admin access required.", 403));
  }
  next();
};

// All routes below require a logged-in ADMIN
router.use(protect, requireAdmin);

router.get("/stats", getAdminStats);

router.get("/channels", getChannels);
router.patch("/channels/:id/status", updateChannelStatus);

router.get("/keywords", getKeywords);
router.post("/keywords", createKeyword);
router.patch("/keywords/:id/toggle", toggleKeyword);
router.delete("/keywords/:id", deleteKeyword);

router.get("/videos", getAdminVideos);
router.patch("/videos/:id/moderation", updateVideoModeration);

module.exports = router;