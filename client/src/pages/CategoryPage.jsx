import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Loader2, RefreshCw } from "lucide-react";
import api from "../api/axios";
import VideoCard from "../components/video/VideoCard";

export default function CategoryPage() {
  const { slug } = useParams();
  const [category, setCategory] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [autoSearching, setAutoSearching] = useState(false);
  const [error, setError] = useState("");

  const fetchCategoryVideos = async (forceSearch = false) => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/categories/${slug}`);
      const cat = res.data.category || null;
      const existing = res.data.videos || [];
      setCategory(cat);
      setVideos(existing);

      const searchQuery = cat?.name || slug.replace(/-/g, " ");
      if (forceSearch || existing.length === 0) {
        setAutoSearching(true);
        const searchRes = await api.get(
          `/videos/search?q=${encodeURIComponent(searchQuery)}`
        );
        const fetched = searchRes.data.videos || [];
        if (fetched.length > 0) {
          setVideos(fetched);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load category.");
    } finally {
      setAutoSearching(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategoryVideos(false);
  }, [slug]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <Link
        to="/"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#606060] transition hover:text-[#0f0f0f]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4">
        <h1 className="text-2xl font-bold text-[#0f0f0f]">
          {category?.name || slug.replace(/-/g, " ")}
        </h1>

        <button
          onClick={() => fetchCategoryVideos(true)}
          disabled={loading || autoSearching}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#f2f2f2] px-4 py-1.5 text-sm font-medium text-[#0f0f0f] transition hover:bg-[#e5e5e5] disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${autoSearching ? "animate-spin" : ""}`} />
          Refresh videos
        </button>
      </div>

      {loading || autoSearching ? (
        <div className="flex items-center justify-center py-20 text-sm text-gray-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-gray-600" />
          {autoSearching
            ? "Searching YouTube & filtering educational videos..."
            : "Loading category videos..."}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : videos.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-[#f9f9f9] p-10 text-center text-sm text-gray-600">
          No filtered videos found for this topic yet. Click <strong>Refresh videos</strong> to
          retry.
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