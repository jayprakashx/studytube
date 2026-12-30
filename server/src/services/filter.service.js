const prisma = require("../config/db");

// YouTube official category IDs that commonly contain study material
const EDUCATIONAL_YT_CATEGORY_IDS = new Set(["27", "28"]); // 27 = Education, 28 = Science & Technology

// Minimum score required for a video to pass the filter
const PASS_THRESHOLD = 3;

async function loadFilterRules() {
  const [keywords, channels] = await Promise.all([
    prisma.filter_keywords.findMany({ where: { is_active: true } }),
    prisma.channels.findMany({
      where: { status: { in: ["APPROVED", "REJECTED"] } },
      select: { youtube_channel_id: true, status: true },
    }),
  ]);

  const allowKeywords = keywords.filter((k) => k.type === "ALLOW");
  const blockKeywords = keywords.filter((k) => k.type === "BLOCK");
  const approvedChannels = new Set(
    channels.filter((c) => c.status === "APPROVED").map((c) => c.youtube_channel_id)
  );
  const rejectedChannels = new Set(
    channels.filter((c) => c.status === "REJECTED").map((c) => c.youtube_channel_id)
  );

  return { allowKeywords, blockKeywords, approvedChannels, rejectedChannels };
}

/**
 * Scores a single YouTube video candidate.
 * Returns { passed, score, reasons }.
 */
function evaluateVideo(video, rules) {
  const reasons = [];
  let score = 0;

  // Hard reject: non-embeddable or admin-rejected channel
  if (video.isEmbeddable === false) {
    return { passed: false, score: -100, reasons: ["Video embedding disabled"] };
  }

  if (rules.rejectedChannels.has(video.youtubeChannelId)) {
    return { passed: false, score: -100, reasons: ["Rejected channel"] };
  }

  // Boost: admin-approved educational channel
  if (rules.approvedChannels.has(video.youtubeChannelId)) {
    score += 6;
    reasons.push("Approved channel (+6)");
  }

  // Boost: YouTube Education / Science & Tech category
  if (EDUCATIONAL_YT_CATEGORY_IDS.has(String(video.ytCategoryId))) {
    score += 4;
    reasons.push(`YouTube category ${video.ytCategoryId} (+4)`);
  }

  const titleLower = (video.title || "").toLowerCase();
  const descLower = (video.description || "").toLowerCase();

  // Positive keyword scoring (title match counts 2x, description counts 1x)
  for (const rule of rules.allowKeywords) {
    const kw = rule.keyword.toLowerCase();
    if (titleLower.includes(kw)) {
      score += rule.weight * 2;
      reasons.push(`Title match "${kw}" (+${rule.weight * 2})`);
    } else if (descLower.includes(kw)) {
      score += rule.weight;
      reasons.push(`Description match "${kw}" (+${rule.weight})`);
    }
  }

  // Negative keyword scoring
  for (const rule of rules.blockKeywords) {
    const kw = rule.keyword.toLowerCase();
    if (titleLower.includes(kw)) {
      score -= rule.weight * 2;
      reasons.push(`Blocked title term "${kw}" (-${rule.weight * 2})`);
    } else if (descLower.includes(kw)) {
      score -= rule.weight;
      reasons.push(`Blocked description term "${kw}" (-${rule.weight})`);
    }
  }

  // Filter out very short clips (< 60s) to discourage Shorts
  if (video.durationSeconds > 0 && video.durationSeconds < 60) {
    score -= 4;
    reasons.push("Short-form video <60s (-4)");
  }

  return {
    passed: score >= PASS_THRESHOLD,
    score,
    reasons,
  };
}

module.exports = { loadFilterRules, evaluateVideo, PASS_THRESHOLD };