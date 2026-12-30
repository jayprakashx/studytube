/**
 * Converts YouTube ISO 8601 duration (e.g., "PT1H2M10S") to seconds.
 */
function parseIsoDuration(isoDuration) {
  if (!isoDuration || typeof isoDuration !== "string") return 0;

  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;

  const hours = parseInt(match[1] || "0", 10);
  const minutes = parseInt(match[2] || "0", 10);
  const seconds = parseInt(match[3] || "0", 10);

  return hours * 3600 + minutes * 60 + seconds;
}

module.exports = { parseIsoDuration };