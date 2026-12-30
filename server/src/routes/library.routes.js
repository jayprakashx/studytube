const express = require("express");
const { protect } = require("../middleware/auth.middleware");
const {
  recordWatch,
  getWatchHistory,
  saveProgress,
  getBookmarks,
  toggleBookmark,
  getVideoStatus,
  getPlaylists,
  createPlaylist,
  addVideoToPlaylist,
  removeVideoFromPlaylist,
  deletePlaylist,
} = require("../controllers/library.controller");

const router = express.Router();

// All library routes require authentication
router.use(protect);

// History & progress
router.get("/history", getWatchHistory);
router.post("/history/:youtubeVideoId", recordWatch);
router.put("/progress/:youtubeVideoId", saveProgress);

// Bookmarks & per-video status
router.get("/bookmarks", getBookmarks);
router.post("/bookmarks/:youtubeVideoId", toggleBookmark);
router.get("/status/:youtubeVideoId", getVideoStatus);

// Playlists
router.get("/playlists", getPlaylists);
router.post("/playlists", createPlaylist);
router.post("/playlists/:playlistId/videos", addVideoToPlaylist);
router.delete("/playlists/:playlistId/videos/:youtubeVideoId", removeVideoFromPlaylist);
router.delete("/playlists/:playlistId", deletePlaylist);

module.exports = router;