const express = require("express");
const {
  getCategories,
  getVideosByCategory,
} = require("../controllers/category.controller");

const router = express.Router();

router.get("/", getCategories);
router.get("/:slug/videos", getVideosByCategory);

module.exports = router;