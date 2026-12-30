import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Home,
  History,
  ListVideo,
  Bookmark,
  Shield,
  ChevronRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useUI } from "../context/UIContext";
import VideoCard from "../components/video/VideoCard";
import VideoCardSkeleton from "../components/video/VideoCardSkeleton";

const AVATAR_COLORS = [
  "bg-blue-600",
  "bg-emerald-600",
  "bg-purple-600",
  "bg-rose-600",
  "bg-amber-600",
  "bg-cyan-600",
];

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAllChannels, setShowAllChannels] = useState(false);
  const chipBarRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { sidebarOpen, subscriptions } = useUI();

  useEffect(() => {
    setLoading(true);
    setError("");
    Promise.all([api.get("/categories"), api.get("/videos/feed")])
      .then(([catRes, vidRes]) => {
        setCategories(catRes.data.categories || []);
        setVideos(vidRes.data.videos || []);
      })
      .catch(() => {
        setError("Failed to load study content. Make sure the backend server is running.");
      })
      .finally(() => setLoading(false));
  }, []);

  const visibleChannels = showAllChannels
    ? subscriptions
    : subscriptions.slice(0, 7);

  const handleChipClick = (searchText) => {
    navigate(`/search?q=${encodeURIComponent(searchText)}`);
  };

  const scrollChipsRight = () => {
    chipBarRef.current?.scrollBy({ left: 260, behavior: "smooth" });
  };

  const gridColsClass = sidebarOpen
    ? "grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 xl:grid-cols-3"
    : "grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

  return (
    <div className="flex min-h-[calc(100vh-56px)] bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Collapsible Left Sidebar */}
      {sidebarOpen && (
        <aside className="sticky top-14 h-[calc(100vh-56px)] w-56 shrink-0 overflow-y-auto px-3 py-3">
          <div className="space-y-1 border-b border-[var(--border-color)] pb-3">
            <Link
              to="/"
              className="flex items-center gap-4 rounded-xl bg-[var(--bg-secondary)] px-3 py-2 text-sm font-medium text-[var(--text-primary)]"
            >
              <Home className="h-5 w-5" />
              Home
            </Link>
          </div>

          {/* Subscriptions (Only visible when logged in) */}
          <div className="mt-3 space-y-0.5 border-b border-[var(--border-color)] pb-3">
            <div className="mb-1 flex items-center gap-1 px-3 py-1.5 text-sm font-semibold text-[var(--text-primary)]">
              <span>Subscriptions</span>
              <ChevronRight className="h-4 w-4 text-[var(--text-secondary)]" />
            </div>

            {!user ? (
              <Link
                to="/login"
                className="block rounded-xl px-3 py-2 text-xs text-[var(--text-secondary)] transition hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
              >
                Sign in to see your subscribed channels.
              </Link>
            ) : subscriptions.length === 0 ? (
              <p className="px-3 py-2 text-xs text-[var(--text-secondary)]">
                No subscribed channels yet. Open a video and click Subscribe.
              </p>
            ) : (
              <>
                {visibleChannels.map((ch, idx) => (
                  <button
                    key={ch.id || ch.name}
                    onClick={() => handleChipClick(ch.name)}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-[var(--text-primary)] transition hover:bg-[var(--bg-secondary)]"
                  >
                    {ch.avatarUrl ? (
                      <img
                        src={ch.avatarUrl}
                        alt={ch.name}
                        className="h-6 w-6 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ${
                          AVATAR_COLORS[idx % AVATAR_COLORS.length]
                        }`}
                      >
                        {ch.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="flex-1 truncate">{ch.name}</span>
                  </button>
                ))}

                {subscriptions.length > 7 && (
                  <button
                    onClick={() => setShowAllChannels((prev) => !prev)}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-[var(--text-primary)] transition hover:bg-[var(--bg-secondary)]"
                  >
                    {showAllChannels ? (
                      <>
                        <ChevronUp className="h-5 w-5" />
                        <span>Show less</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-5 w-5" />
                        <span>Show more</span>
                      </>
                    )}
                  </button>
                )}
              </>
            )}
          </div>

          {/* You Section */}
          <div className="mt-3 space-y-1">
            <p className="px-3 pb-1 text-xs font-semibold text-[var(--text-secondary)]">
              You
            </p>
            <Link
              to="/dashboard"
              className="flex items-center gap-4 rounded-xl px-3 py-2 text-sm text-[var(--text-primary)] transition hover:bg-[var(--bg-secondary)]"
            >
              <History className="h-5 w-5" />
              History
            </Link>
            <Link
              to="/dashboard"
              className="flex items-center gap-4 rounded-xl px-3 py-2 text-sm text-[var(--text-primary)] transition hover:bg-[var(--bg-secondary)]"
            >
              <ListVideo className="h-5 w-5" />
              Playlists
            </Link>
            <Link
              to="/dashboard"
              className="flex items-center gap-4 rounded-xl px-3 py-2 text-sm text-[var(--text-primary)] transition hover:bg-[var(--bg-secondary)]"
            >
              <Bookmark className="h-5 w-5" />
              Bookmarks
            </Link>
            {user?.role === "ADMIN" && (
              <Link
                to="/admin"
                className="flex items-center gap-4 rounded-xl px-3 py-2 text-sm text-amber-500 transition hover:bg-[var(--bg-secondary)]"
              >
                <Shield className="h-5 w-5" />
                Admin Panel
              </Link>
            )}
          </div>
        </aside>
      )}

      {/* Main Content */}
      <main className="min-w-0 flex-1 px-4 pb-10 sm:px-6">
        {/* Chips Bar */}
        <div className="sticky top-14 z-30 -mx-4 mb-5 flex items-center gap-2 bg-[var(--bg-primary)]/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
          <div
            ref={chipBarRef}
            className="no-scrollbar flex flex-1 items-center gap-2.5 overflow-x-auto scroll-smooth"
          >
            <Link
              to="/"
              className="shrink-0 rounded-lg bg-[var(--chip-active-bg)] px-3 py-1.5 text-sm font-medium text-[var(--chip-active-text)]"
            >
              All
            </Link>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleChipClick(cat.name)}
                className="shrink-0 rounded-lg bg-[var(--bg-secondary)] px-3 py-1.5 text-sm font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
              >
                {cat.name}
              </button>
            ))}
          </div>

          <button
            onClick={scrollChipsRight}
            aria-label="Scroll categories right"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--text-primary)] transition hover:bg-[var(--bg-secondary)]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Video Grid / Skeleton Loader */}
        {loading ? (
          <div className={`grid ${gridColsClass}`}>
            {Array.from({ length: 9 }).map((_, idx) => (
              <VideoCardSkeleton key={idx} />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-500">
            {error}
          </div>
        ) : videos.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-10 text-center text-sm text-[var(--text-secondary)]">
            No videos cached yet. Click any category chip above to auto-search and load lessons.
          </div>
        ) : (
          <div className={`grid ${gridColsClass}`}>
            {videos.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}