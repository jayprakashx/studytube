import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Database } from "lucide-react";
import api from "../api/axios";
import VideoCard from "../components/video/VideoCard";
import VideoCardSkeleton from "../components/video/VideoCardSkeleton";

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const [videos, setVideos] = useState([]);
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!query.trim()) return;
    setLoading(true);
    setError("");
    api
      .get(`/videos/search?q=${encodeURIComponent(query)}`)
      .then((res) => {
        setVideos(res.data.videos || []);
        setSource(res.data.source || "");
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Search failed. Please try again.");
      })
      .finally(() => setLoading(false));
  }, [query]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">
            Results for <span className="text-[#3ea6ff]">"{query}"</span>
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Filtered through StudyTube's educational scoring engine
          </p>
        </div>

        {source && !loading && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-1 text-xs text-[var(--text-secondary)]">
            <Database className="h-3.5 w-3.5" />
            {source === "cache" ? "Served from cache" : "Fetched from YouTube"}
          </span>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <VideoCardSkeleton key={idx} />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-500">
          {error}
        </div>
      ) : videos.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-8 text-center text-sm text-[var(--text-secondary)]">
          No educational videos matched your search. Try a more specific study topic.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {videos.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      )}
    </main>
  );
}