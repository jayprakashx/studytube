const prisma = require("../config/db");
const AppError = require("../utils/AppError");

function formatVideo(v) {
  if (!v) return null;
  return {
    id: v.id,
    youtubeVideoId: v.youtube_video_id,
    title: v.title,
    description: v.description,
    thumbnailUrl: v.thumbnail_url,
    durationSeconds: v.duration_seconds,
    eduScore: v.edu_score != null ? Number(v.edu_score) : 0,
    moderationStatus: v.moderation_status,
    lastSyncedAt: v.last_synced_at,
    channel: v.channels
      ? {
          id: v.channels.id,
          youtubeChannelId: v.channels.youtube_channel_id,
          name: v.channels.name,
          status: v.channels.status,
        }
      : null,
    category: v.categories
      ? {
          id: v.categories.id,
          name: v.categories.name,
          slug: v.categories.slug,
        }
      : null,
  };
}

// Helper: find active video by YouTube ID
async function findVideoOrFail(youtubeVideoId) {
  const video = await prisma.videos.findUnique({
    where: { youtube_video_id: youtubeVideoId },
  });
  if (!video) {
    throw new AppError("Video not found in StudyTube database.", 404);
  }
  return video;
}

/* ---------------- WATCH HISTORY & PROGRESS ---------------- */

const recordWatch = async (req, res, next) => {
  try {
    const { youtubeVideoId } = req.params;
    const video = await findVideoOrFail(youtubeVideoId);

    const entry = await prisma.watch_history.upsert({
      where: {
        user_id_video_id: {
          user_id: req.user.id,
          video_id: video.id,
        },
      },
      update: { last_watched_at: new Date() },
      create: {
        user_id: req.user.id,
        video_id: video.id,
        last_watched_at: new Date(),
      },
    });

    res.status(201).json({
      success: true,
      entry: {
        id: entry.id,
        userId: entry.user_id,
        videoId: entry.video_id,
        lastWatchedAt: entry.last_watched_at,
      },
    });
  } catch (err) {
    next(err);
  }
};

const getWatchHistory = async (req, res, next) => {
  try {
    const history = await prisma.watch_history.findMany({
      where: { user_id: req.user.id },
      include: {
        videos: { include: { channels: true, categories: true } },
      },
      orderBy: { last_watched_at: "desc" },
      take: 30,
    });

    res.json({
      success: true,
      history: history.map((h) => ({
        id: h.id,
        userId: h.user_id,
        videoId: h.video_id,
        lastWatchedAt: h.last_watched_at,
        video: formatVideo(h.videos),
      })),
    });
  } catch (err) {
    next(err);
  }
};

const saveProgress = async (req, res, next) => {
  try {
    const { youtubeVideoId } = req.params;
    const positionSeconds = Math.max(parseInt(req.body.positionSeconds || "0", 10), 0);
    const video = await findVideoOrFail(youtubeVideoId);

    const completed =
      video.duration_seconds > 0 && positionSeconds >= video.duration_seconds * 0.9;

    const progress = await prisma.watch_progress.upsert({
      where: {
        user_id_video_id: {
          user_id: req.user.id,
          video_id: video.id,
        },
      },
      update: {
        last_position_seconds: positionSeconds,
        watched_seconds: positionSeconds,
        is_completed: completed,
        updated_at: new Date(),
      },
      create: {
        user_id: req.user.id,
        video_id: video.id,
        last_position_seconds: positionSeconds,
        watched_seconds: positionSeconds,
        is_completed: completed,
        updated_at: new Date(),
      },
    });

    res.json({
      success: true,
      progress: {
        id: progress.id,
        userId: progress.user_id,
        videoId: progress.video_id,
        positionSeconds: progress.last_position_seconds,
        completed: progress.is_completed,
        updatedAt: progress.updated_at,
      },
    });
  } catch (err) {
    next(err);
  }
};

/* ---------------- BOOKMARKS ---------------- */

const getBookmarks = async (req, res, next) => {
  try {
    const bookmarks = await prisma.bookmarks.findMany({
      where: { user_id: req.user.id },
      include: {
        videos: { include: { channels: true, categories: true } },
      },
      orderBy: { created_at: "desc" },
    });

    res.json({
      success: true,
      bookmarks: bookmarks.map((b) => ({
        id: b.id,
        userId: b.user_id,
        videoId: b.video_id,
        createdAt: b.created_at,
        video: formatVideo(b.videos),
      })),
    });
  } catch (err) {
    next(err);
  }
};

const toggleBookmark = async (req, res, next) => {
  try {
    const { youtubeVideoId } = req.params;
    const video = await findVideoOrFail(youtubeVideoId);

    const existing = await prisma.bookmarks.findUnique({
      where: {
        user_id_video_id: {
          user_id: req.user.id,
          video_id: video.id,
        },
      },
    });

    if (existing) {
      await prisma.bookmarks.delete({ where: { id: existing.id } });
      return res.json({ success: true, bookmarked: false, message: "Removed from bookmarks" });
    }

    await prisma.bookmarks.create({
      data: {
        user_id: req.user.id,
        video_id: video.id,
      },
    });

    res.status(201).json({ success: true, bookmarked: true, message: "Saved to bookmarks" });
  } catch (err) {
    next(err);
  }
};

const getVideoStatus = async (req, res, next) => {
  try {
    const { youtubeVideoId } = req.params;
    const video = await findVideoOrFail(youtubeVideoId);

    const [bookmark, progress] = await Promise.all([
      prisma.bookmarks.findUnique({
        where: { user_id_video_id: { user_id: req.user.id, video_id: video.id } },
      }),
      prisma.watch_progress.findUnique({
        where: { user_id_video_id: { user_id: req.user.id, video_id: video.id } },
      }),
    ]);

    res.json({
      success: true,
      bookmarked: Boolean(bookmark),
      positionSeconds: progress?.last_position_seconds || 0,
      completed: progress?.is_completed || false,
    });
  } catch (err) {
    next(err);
  }
};

/* ---------------- PLAYLISTS ---------------- */

const getPlaylists = async (req, res, next) => {
  try {
    const playlists = await prisma.playlists.findMany({
      where: { user_id: req.user.id },
      include: {
        playlist_videos: {
          include: {
            videos: { include: { channels: true, categories: true } },
          },
          orderBy: { position: "asc" },
        },
      },
      orderBy: { created_at: "desc" },
    });

    res.json({
      success: true,
      playlists: playlists.map((pl) => ({
        id: pl.id,
        userId: pl.user_id,
        title: pl.title,
        description: pl.description,
        createdAt: pl.created_at,
        videos: pl.playlist_videos.map((pv) => ({
          id: pv.id,
          playlistId: pv.playlist_id,
          videoId: pv.video_id,
          position: pv.position,
          addedAt: pv.added_at,
          video: formatVideo(pv.videos),
        })),
      })),
    });
  } catch (err) {
    next(err);
  }
};

const createPlaylist = async (req, res, next) => {
  try {
    const title = (req.body.title || "").trim();
    const description = (req.body.description || "").trim() || null;

    if (!title) {
      return next(new AppError("Playlist title is required.", 400));
    }

    const playlist = await prisma.playlists.create({
      data: {
        user_id: req.user.id,
        title,
        description,
      },
      include: { playlist_videos: true },
    });

    res.status(201).json({
      success: true,
      playlist: {
        id: playlist.id,
        userId: playlist.user_id,
        title: playlist.title,
        description: playlist.description,
        createdAt: playlist.created_at,
        videos: [],
      },
    });
  } catch (err) {
    next(err);
  }
};

const addVideoToPlaylist = async (req, res, next) => {
  try {
    const playlistId = parseInt(req.params.playlistId, 10);
    const { youtubeVideoId } = req.body;

    if (!youtubeVideoId) {
      return next(new AppError("youtubeVideoId is required.", 400));
    }

    const playlist = await prisma.playlists.findFirst({
      where: { id: playlistId, user_id: req.user.id },
    });
    if (!playlist) {
      return next(new AppError("Playlist not found.", 404));
    }

    const video = await findVideoOrFail(youtubeVideoId);

    const existing = await prisma.playlist_videos.findUnique({
      where: {
        playlist_id_video_id: { playlist_id: playlistId, video_id: video.id },
      },
    });
    if (existing) {
      return res.json({ success: true, message: "Video is already in this playlist." });
    }

    const count = await prisma.playlist_videos.count({ where: { playlist_id: playlistId } });

    await prisma.playlist_videos.create({
      data: {
        playlist_id: playlistId,
        video_id: video.id,
        position: count + 1,
      },
    });

    res.status(201).json({ success: true, message: "Added to playlist." });
  } catch (err) {
    next(err);
  }
};

const removeVideoFromPlaylist = async (req, res, next) => {
  try {
    const playlistId = parseInt(req.params.playlistId, 10);
    const { youtubeVideoId } = req.params;

    const playlist = await prisma.playlists.findFirst({
      where: { id: playlistId, user_id: req.user.id },
    });
    if (!playlist) {
      return next(new AppError("Playlist not found.", 404));
    }

    const video = await findVideoOrFail(youtubeVideoId);

    await prisma.playlist_videos.deleteMany({
      where: { playlist_id: playlistId, video_id: video.id },
    });

    res.json({ success: true, message: "Removed from playlist." });
  } catch (err) {
    next(err);
  }
};

const deletePlaylist = async (req, res, next) => {
  try {
    const playlistId = parseInt(req.params.playlistId, 10);
    const deleted = await prisma.playlists.deleteMany({
      where: { id: playlistId, user_id: req.user.id },
    });

    if (deleted.count === 0) {
      return next(new AppError("Playlist not found.", 404));
    }

    res.json({ success: true, message: "Playlist deleted." });
  } catch (err) {
    next(err);
  }
};

module.exports = {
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
};