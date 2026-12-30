const prisma = require("../config/db");
const AppError = require("../utils/AppError");

function formatChannel(c) {
  return {
    id: c.id,
    youtubeChannelId: c.youtube_channel_id,
    name: c.name,
    status: c.status,
    primaryCategoryId: c.primary_category_id,
    lastSyncedAt: c.last_synced_at,
    ...(c._count ? { _count: c._count } : {}),
  };
}

function formatKeyword(k) {
  return {
    id: k.id,
    keyword: k.keyword,
    type: k.type,
    weight: k.weight,
    categoryId: k.category_id,
    isActive: k.is_active,
  };
}

function formatVideo(v) {
  return {
    id: v.id,
    youtubeVideoId: v.youtube_video_id,
    title: v.title,
    description: v.description,
    thumbnailUrl: v.thumbnail_url,
    durationSeconds: v.duration_seconds,
    eduScore: v.edu_score != null ? Number(v.edu_score) : 0,
    isEmbeddable: v.is_embeddable,
    moderationStatus: v.moderation_status,
    lastSyncedAt: v.last_synced_at,
    channel: v.channels ? formatChannel(v.channels) : null,
    category: v.categories
      ? {
          id: v.categories.id,
          name: v.categories.name,
          slug: v.categories.slug,
        }
      : null,
  };
}

/* ---------------- DASHBOARD STATS ---------------- */

const getAdminStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalVideos,
      totalChannels,
      pendingChannels,
      activeKeywords,
    ] = await Promise.all([
      prisma.users.count(),
      prisma.videos.count(),
      prisma.channels.count(),
      prisma.channels.count({ where: { status: "PENDING" } }),
      prisma.filter_keywords.count({ where: { is_active: true } }),
    ]);

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalVideos,
        totalChannels,
        pendingChannels,
        activeKeywords,
      },
    });
  } catch (err) {
    next(err);
  }
};

/* ---------------- CHANNELS ---------------- */

const getChannels = async (req, res, next) => {
  try {
    const status = req.query.status;
    const where =
      status && ["PENDING", "APPROVED", "REJECTED"].includes(status)
        ? { status }
        : {};

    const channels = await prisma.channels.findMany({
      where,
      include: {
        _count: { select: { videos: true } },
      },
      orderBy: [{ status: "asc" }, { last_synced_at: "desc" }],
    });

    res.json({
      success: true,
      count: channels.length,
      channels: channels.map(formatChannel),
    });
  } catch (err) {
    next(err);
  }
};

const updateChannelStatus = async (req, res, next) => {
  try {
    const channelId = parseInt(req.params.id, 10);
    const { status } = req.body;

    if (!["PENDING", "APPROVED", "REJECTED"].includes(status)) {
      return next(
        new AppError("Status must be PENDING, APPROVED, or REJECTED.", 400)
      );
    }

    const channel = await prisma.channels.update({
      where: { id: channelId },
      data: { status },
    });

    res.json({ success: true, channel: formatChannel(channel) });
  } catch (err) {
    next(err);
  }
};

/* ---------------- FILTER KEYWORDS ---------------- */

const getKeywords = async (req, res, next) => {
  try {
    const keywords = await prisma.filter_keywords.findMany({
      orderBy: [{ type: "asc" }, { weight: "desc" }, { keyword: "asc" }],
    });

    res.json({
      success: true,
      count: keywords.length,
      keywords: keywords.map(formatKeyword),
    });
  } catch (err) {
    next(err);
  }
};

const createKeyword = async (req, res, next) => {
  try {
    const keyword = (req.body.keyword || "").trim().toLowerCase();
    const type = (req.body.type || "").toUpperCase();
    const weight = Math.min(Math.max(parseInt(req.body.weight || "2", 10), 1), 10);

    if (!keyword) {
      return next(new AppError("Keyword is required.", 400));
    }
    if (!["ALLOW", "BLOCK"].includes(type)) {
      return next(new AppError("Type must be ALLOW or BLOCK.", 400));
    }

    const created = await prisma.filter_keywords.upsert({
      where: {
        keyword_type: { keyword, type },
      },
      update: { weight, is_active: true },
      create: { keyword, type, weight, is_active: true },
    });

    res.status(201).json({ success: true, keyword: formatKeyword(created) });
  } catch (err) {
    next(err);
  }
};

const toggleKeyword = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = await prisma.filter_keywords.findUnique({ where: { id } });

    if (!existing) {
      return next(new AppError("Keyword not found.", 404));
    }

    const updated = await prisma.filter_keywords.update({
      where: { id },
      data: { is_active: !existing.is_active },
    });

    res.json({ success: true, keyword: formatKeyword(updated) });
  } catch (err) {
    next(err);
  }
};

const deleteKeyword = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    await prisma.filter_keywords.delete({ where: { id } });
    res.json({ success: true, message: "Keyword deleted." });
  } catch (err) {
    next(err);
  }
};

/* ---------------- VIDEOS MODERATION ---------------- */

const getAdminVideos = async (req, res, next) => {
  try {
    const videos = await prisma.videos.findMany({
      include: { channels: true, categories: true },
      orderBy: [{ last_synced_at: "desc" }],
      take: 50,
    });

    res.json({
      success: true,
      count: videos.length,
      videos: videos.map(formatVideo),
    });
  } catch (err) {
    next(err);
  }
};

const updateVideoModeration = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    let { moderationStatus } = req.body;

    if (moderationStatus === "HIDDEN") {
      moderationStatus = "BLOCKED";
    }

    if (!["ACTIVE", "FLAGGED", "BLOCKED"].includes(moderationStatus)) {
      return next(
        new AppError("moderationStatus must be ACTIVE, FLAGGED, or BLOCKED.", 400)
      );
    }

    const video = await prisma.videos.update({
      where: { id },
      data: { moderation_status: moderationStatus },
      include: { channels: true, categories: true },
    });

    res.json({ success: true, video: formatVideo(video) });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAdminStats,
  getChannels,
  updateChannelStatus,
  getKeywords,
  createKeyword,
  toggleKeyword,
  deleteKeyword,
  getAdminVideos,
  updateVideoModeration,
};