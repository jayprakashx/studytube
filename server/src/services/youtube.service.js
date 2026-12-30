const crypto = require("crypto");
const prisma = require("../config/db");
const AppError = require("../utils/AppError");
const { parseIsoDuration } = require("../utils/parseIsoDuration");
const { loadFilterRules, evaluateVideo } = require("./filter.service");

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";
const CACHE_TTL_HOURS = 24;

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

function makeQueryHash(query, categorySlug = "") {
  const normalized = `${query.trim().toLowerCase()}|${categorySlug.trim().toLowerCase()}`;
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

function getApiKey() {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey || apiKey === "your_youtube_data_api_v3_key") {
    throw new AppError("YOUTUBE_API_KEY is not configured in server/.env", 500);
  }
  return apiKey;
}

async function fetchYoutubeJson(url) {
  const res = await fetch(url);
  const data = await res.json();

  if (!res.ok) {
    const reason = data?.error?.errors?.[0]?.reason;
    if (reason === "quotaExceeded") {
      throw new AppError("Daily YouTube API quota reached. Try again tomorrow.", 429);
    }
    const msg = data?.error?.message || "YouTube API request failed";
    throw new AppError(msg, res.status >= 400 && res.status < 500 ? res.status : 502);
  }

  return data;
}

/**
 * Searches educational videos using cache-first strategy,
 * filters them with filter.service, and stores metadata in MySQL.
 */
async function searchEducationalVideos(rawQuery, categorySlug = null, maxResults = 15) {
  const query = rawQuery.trim();
  if (!query) {
    throw new AppError("Search query cannot be empty", 400);
  }

  const queryHash = makeQueryHash(query, categorySlug || "");

  // 1. Check MySQL search_cache first
  const cached = await prisma.search_cache.findUnique({ where: { query_hash: queryHash } });
  if (cached && cached.expires_at > new Date()) {
    const videoIds = Array.isArray(cached.video_ids_json) ? cached.video_ids_json : [];
    if (videoIds.length > 0) {
      const videos = await prisma.videos.findMany({
        where: {
          youtube_video_id: { in: videoIds },
          moderation_status: "ACTIVE",
        },
        include: { channels: true, categories: true },
      });

      const orderMap = new Map(videoIds.map((id, i) => [id, i]));
      videos.sort(
        (a, b) =>
          (orderMap.get(a.youtube_video_id) ?? 0) -
          (orderMap.get(b.youtube_video_id) ?? 0)
      );

      return { source: "cache", videos: videos.map(formatVideo) };
    }
  }

  // 2. Cache miss -> call YouTube search.list (100 quota units)
  const apiKey = getApiKey();
  const searchParams = new URLSearchParams({
    part: "snippet",
    type: "video",
    q: `${query} tutorial lecture`,
    maxResults: String(Math.min(maxResults, 25)),
    videoEmbeddable: "true",
    safeSearch: "strict",
    key: apiKey,
  });

  const searchData = await fetchYoutubeJson(`${YOUTUBE_API_BASE}/search?${searchParams}`);
  const candidateIds = (searchData.items || [])
    .map((item) => item?.id?.videoId)
    .filter(Boolean);

  if (candidateIds.length === 0) {
    return { source: "youtube", videos: [] };
  }

  // 3. Batch fetch full video details via videos.list (1 quota unit)
  const detailParams = new URLSearchParams({
    part: "snippet,contentDetails,status",
    id: candidateIds.join(","),
    key: apiKey,
  });
  const detailData = await fetchYoutubeJson(`${YOUTUBE_API_BASE}/videos?${detailParams}`);

  // 4. Score & filter candidates
  const rules = await loadFilterRules();
  const categoryRecord = categorySlug
    ? await prisma.categories.findUnique({ where: { slug: categorySlug } })
    : null;

  const savedVideos = [];

  for (const item of detailData.items || []) {
    const snippet = item.snippet || {};
    const contentDetails = item.contentDetails || {};
    const status = item.status || {};

    const candidate = {
      youtubeVideoId: item.id,
      youtubeChannelId: snippet.channelId,
      channelName: snippet.channelTitle || "Unknown Channel",
      title: snippet.title || "",
      description: snippet.description || "",
      thumbnailUrl:
        snippet.thumbnails?.high?.url ||
        snippet.thumbnails?.medium?.url ||
        snippet.thumbnails?.default?.url ||
        "",
      durationSeconds: parseIsoDuration(contentDetails.duration),
      ytCategoryId: snippet.categoryId,
      isEmbeddable: status.embeddable !== false,
    };

    const result = evaluateVideo(candidate, rules);
    if (!result.passed) continue;

    // Upsert channel
    const channel = await prisma.channels.upsert({
      where: { youtube_channel_id: candidate.youtubeChannelId },
      update: { name: candidate.channelName, last_synced_at: new Date() },
      create: {
        youtube_channel_id: candidate.youtubeChannelId,
        name: candidate.channelName,
        status: "PENDING",
        primary_category_id: categoryRecord?.id || null,
      },
    });

    // Upsert video
    const savedVideo = await prisma.videos.upsert({
      where: { youtube_video_id: candidate.youtubeVideoId },
      update: {
        title: candidate.title,
        description: candidate.description,
        thumbnail_url: candidate.thumbnailUrl,
        duration_seconds: candidate.durationSeconds,
        edu_score: result.score,
        is_embeddable: candidate.isEmbeddable,
        last_synced_at: new Date(),
      },
      create: {
        youtube_video_id: candidate.youtubeVideoId,
        title: candidate.title,
        description: candidate.description,
        thumbnail_url: candidate.thumbnailUrl,
        duration_seconds: candidate.durationSeconds,
        channel_id: channel.id,
        category_id: categoryRecord?.id || null,
        edu_score: result.score,
        is_embeddable: candidate.isEmbeddable,
        moderation_status: "ACTIVE",
      },
      include: { channels: true, categories: true },
    });

    if (savedVideo.moderation_status === "ACTIVE") {
      savedVideos.push(formatVideo(savedVideo));
    }
  }

  // Sort highest eduScore first
  savedVideos.sort((a, b) => Number(b.eduScore) - Number(a.eduScore));

  // 5. Store result IDs in search_cache for 24 hours
  const expiresAt = new Date(Date.now() + CACHE_TTL_HOURS * 60 * 60 * 1000);
  const videoIdsToCache = savedVideos.map((v) => v.youtubeVideoId);

  await prisma.search_cache.upsert({
    where: { query_hash: queryHash },
    update: { video_ids_json: videoIdsToCache, expires_at: expiresAt },
    create: {
      query_hash: queryHash,
      query_text: query,
      video_ids_json: videoIdsToCache,
      expires_at: expiresAt,
    },
  });

  return { source: "youtube", videos: savedVideos };
}

module.exports = { searchEducationalVideos };