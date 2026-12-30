const prisma = require("../config/db");

/**
 * Unbiased Fisher-Yates shuffle so every refresh returns a fresh order.
 */
function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Maps a snake_case Prisma video row to the camelCase shape the frontend expects.
 */
function formatVideo(v, extra = {}) {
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
    ...extra,
  };
}

/**
 * Scores candidate videos based on a user's past interactions,
 * then shuffles the top pool so refreshing shows fresh videos.
 */
async function getPersonalizedFeed(userId = null, limit = 24) {
  const candidates = await prisma.videos.findMany({
    where: { moderation_status: "ACTIVE" },
    include: { channels: true, categories: true },
    orderBy: [{ edu_score: "desc" }, { last_synced_at: "desc" }],
    take: 150,
  });

  // Guest / cold-start fallback: shuffle top pool before slicing
  if (!userId) {
    const poolSize = Math.min(candidates.length, Math.max(limit * 3, 60));
    const freshVideos = shuffleArray(candidates.slice(0, poolSize))
      .slice(0, limit)
      .map((v) => formatVideo(v));

    return {
      mode: "trending_educational",
      videos: freshVideos,
    };
  }

  const [history, bookmarks, playlists, progress] = await Promise.all([
    prisma.watch_history.findMany({
      where: { user_id: userId },
      include: { videos: { select: { id: true, category_id: true, channel_id: true } } },
      orderBy: { last_watched_at: "desc" },
      take: 50,
    }),
    prisma.bookmarks.findMany({
      where: { user_id: userId },
      include: { videos: { select: { id: true, category_id: true, channel_id: true } } },
    }),
    prisma.playlists.findMany({
      where: { user_id: userId },
      include: {
        playlist_videos: {
          include: { videos: { select: { id: true, category_id: true, channel_id: true } } },
        },
      },
    }),
    prisma.watch_progress.findMany({
      where: { user_id: userId, is_completed: true },
      include: { videos: { select: { id: true, category_id: true, channel_id: true } } },
    }),
  ]);

  const categoryWeights = new Map();
  const channelWeights = new Map();
  const watchedIds = new Set();

  const addWeight = (map, key, amount) => {
    if (!key) return;
    map.set(key, (map.get(key) || 0) + amount);
  };

  // Watch history with recency decay
  history.forEach((item, index) => {
    watchedIds.add(item.video_id);
    const recencyWeight = index < 5 ? 3 : index < 15 ? 2 : 1;
    addWeight(categoryWeights, item.videos?.category_id, recencyWeight);
    addWeight(channelWeights, item.videos?.channel_id, Math.max(recencyWeight - 1, 1));
  });

  // Bookmarks (strongest explicit signal)
  bookmarks.forEach((item) => {
    addWeight(categoryWeights, item.videos?.category_id, 5);
    addWeight(channelWeights, item.videos?.channel_id, 4);
  });

  // Playlists
  playlists.forEach((pl) => {
    pl.playlist_videos.forEach((pv) => {
      addWeight(categoryWeights, pv.videos?.category_id, 4);
      addWeight(channelWeights, pv.videos?.channel_id, 3);
    });
  });

  // Completed lessons
  progress.forEach((item) => {
    watchedIds.add(item.video_id);
    addWeight(categoryWeights, item.videos?.category_id, 4);
    addWeight(channelWeights, item.videos?.channel_id, 3);
  });

  // No history yet -> shuffle top educational videos
  if (categoryWeights.size === 0 && channelWeights.size === 0) {
    const poolSize = Math.min(candidates.length, Math.max(limit * 3, 60));
    return {
      mode: "trending_educational",
      videos: shuffleArray(candidates.slice(0, poolSize))
        .slice(0, limit)
        .map((v) => formatVideo(v)),
    };
  }

  const now = Date.now();

  const ranked = candidates
    .map((video) => {
      const baseEdu = Number(video.edu_score || 0) * 0.4;
      const catBoost = (categoryWeights.get(video.category_id) || 0) * 4;
      const chBoost = (channelWeights.get(video.channel_id) || 0) * 5;

      const ageDays = video.last_synced_at
        ? (now - new Date(video.last_synced_at).getTime()) / (1000 * 60 * 60 * 24)
        : 30;
      const freshnessBoost = Math.max(0, 10 - ageDays * 0.5);

      const watchedPenalty = watchedIds.has(video.id) ? 18 : 0;
      const refreshJitter = Math.random() * 14;

      const recommendationScore =
        baseEdu + catBoost + chBoost + freshnessBoost - watchedPenalty + refreshJitter;

      return formatVideo(video, {
        recommendationScore: Number(recommendationScore.toFixed(2)),
        reason:
          catBoost > 0 && chBoost > 0
            ? "Matches your topics & trusted channel"
            : catBoost > 0
            ? "Based on your study topics"
            : chBoost > 0
            ? "From a channel you study"
            : "Top educational pick",
      });
    })
    .sort((a, b) => b.recommendationScore - a.recommendationScore);

  const topPoolSize = Math.min(ranked.length, Math.max(limit * 2, 40));
  const refreshedFeed = shuffleArray(ranked.slice(0, topPoolSize)).slice(0, limit);

  return {
    mode: "personalized",
    videos: refreshedFeed,
  };
}

module.exports = { getPersonalizedFeed };