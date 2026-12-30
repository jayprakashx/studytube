const prisma = require("../config/db");
const AppError = require("../utils/AppError");
const { searchEducationalVideos } = require("../services/youtube.service");
const { getPersonalizedFeed } = require("../services/recommendation.service");

function formatVideo(v) {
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

const getVideoFeed = async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit || "24", 10), 1), 50);
    const { mode, videos } = await getPersonalizedFeed(req.user?.id || null, limit);

    res.json({
      success: true,
      mode, // "personalized" for logged-in users with history, "trending_educational" otherwise
      count: videos.length,
      videos,
    });
  } catch (err) {
    next(err);
  }
};

const searchVideos = async (req, res, next) => {
  try {
    const query = req.query.q;
    const categorySlug = req.query.category || null;

    if (!query || !query.trim()) {
      return next(new AppError("Please provide a search query using ?q=...", 400));
    }

    const { source, videos } = await searchEducationalVideos(query, categorySlug);

    res.json({
      success: true,
      source, // "youtube" on first call, "cache" on repeat calls (saves quota!)
      count: videos.length,
      videos,
    });
  } catch (err) {
    next(err);
  }
};

const getVideoById = async (req, res, next) => {
  try {
    const { youtubeVideoId } = req.params;

    const video = await prisma.videos.findUnique({
      where: { youtube_video_id: youtubeVideoId },
      include: { channels: true, categories: true },
    });

    if (!video || video.moderation_status !== "ACTIVE") {
      return next(new AppError("Video not found.", 404));
    }

    // StudyTube-selected related educational videos (same category or top edu_score)
    const relatedVideos = await prisma.videos.findMany({
      where: {
        moderation_status: "ACTIVE",
        youtube_video_id: { not: youtubeVideoId },
        ...(video.category_id && { category_id: video.category_id }),
      },
      include: { channels: true, categories: true },
      orderBy: [{ edu_score: "desc" }, { last_synced_at: "desc" }],
      take: 8,
    });

    res.json({
      success: true,
      video: formatVideo(video),
      relatedVideos: relatedVideos.map(formatVideo),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getVideoFeed, searchVideos, getVideoById };