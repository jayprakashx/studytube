const prisma = require("../config/db");
const AppError = require("../utils/AppError");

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

const getCategories = async (req, res, next) => {
  try {
    const categories = await prisma.categories.findMany({
      where: { is_active: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
      },
    });

    res.json({
      success: true,
      count: categories.length,
      categories,
    });
  } catch (err) {
    next(err);
  }
};

const getVideosByCategory = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || "12", 10), 1), 30);
    const skip = (page - 1) * limit;

    const category = await prisma.categories.findUnique({ where: { slug } });
    if (!category || !category.is_active) {
      return next(new AppError("Category not found.", 404));
    }

    const [videos, total] = await Promise.all([
      prisma.videos.findMany({
        where: { category_id: category.id, moderation_status: "ACTIVE" },
        include: { channels: true, categories: true },
        orderBy: [{ edu_score: "desc" }, { last_synced_at: "desc" }],
        skip,
        take: limit,
      }),
      prisma.videos.count({
        where: { category_id: category.id, moderation_status: "ACTIVE" },
      }),
    ]);

    res.json({
      success: true,
      category: {
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      videos: videos.map(formatVideo),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getCategories, getVideosByCategory };