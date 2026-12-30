const prisma = require("../config/db");
const AppError = require("../utils/AppError");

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
      prisma.user.count(),
      prisma.video.count(),
      prisma.channel.count(),
      prisma.channel.count({ where: { status: "PENDING" } }),
      prisma.filterKeyword.count({ where: { isActive: true } }),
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

    const channels = await prisma.channel.findMany({
      where,
      include: {
        _count: { select: { videos: true } },
      },
      orderBy: [{ status: "asc" }, { lastSyncedAt: "desc" }],
    });

    res.json({ success: true, count: channels.length, channels });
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

    const channel = await prisma.channel.update({
      where: { id: channelId },
      data: { status },
    });

    res.json({ success: true, channel });
  } catch (err) {
    next(err);
  }
};

/* ---------------- FILTER KEYWORDS ---------------- */

const getKeywords = async (req, res, next) => {
  try {
    const keywords = await prisma.filterKeyword.findMany({
      orderBy: [{ type: "asc" }, { weight: "desc" }, { keyword: "asc" }],
    });

    res.json({ success: true, count: keywords.length, keywords });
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

    const created = await prisma.filterKeyword.upsert({
      where: { keyword },
      update: { type, weight, isActive: true },
      create: { keyword, type, weight, isActive: true },
    });

    res.status(201).json({ success: true, keyword: created });
  } catch (err) {
    next(err);
  }
};

const toggleKeyword = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = await prisma.filterKeyword.findUnique({ where: { id } });

    if (!existing) {
      return next(new AppError("Keyword not found.", 404));
    }

    const updated = await prisma.filterKeyword.update({
      where: { id },
      data: { isActive: !existing.isActive },
    });

    res.json({ success: true, keyword: updated });
  } catch (err) {
    next(err);
  }
};

const deleteKeyword = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    await prisma.filterKeyword.delete({ where: { id } });
    res.json({ success: true, message: "Keyword deleted." });
  } catch (err) {
    next(err);
  }
};

/* ---------------- VIDEOS MODERATION ---------------- */

const getAdminVideos = async (req, res, next) => {
  try {
    const videos = await prisma.video.findMany({
      include: { channel: true, category: true },
      orderBy: [{ lastSyncedAt: "desc" }],
      take: 50,
    });

    res.json({ success: true, count: videos.length, videos });
  } catch (err) {
    next(err);
  }
};

const updateVideoModeration = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { moderationStatus } = req.body;

    if (!["ACTIVE", "HIDDEN"].includes(moderationStatus)) {
      return next(
        new AppError("moderationStatus must be ACTIVE or HIDDEN.", 400)
      );
    }

    const video = await prisma.video.update({
      where: { id },
      data: { moderationStatus },
      include: { channel: true, category: true },
    });

    res.json({ success: true, video });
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
