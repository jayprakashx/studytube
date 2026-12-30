import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  ListPlus,
  ShieldCheck,
  Loader2,
  Check,
  Plus,
  Maximize2,
  Minimize2,
} from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useUI } from "../context/UIContext";
import { formatDuration } from "../utils/formatDuration";
import StudyTools from "../components/video/StudyTools";

export default function WatchPage() {
  const { youtubeVideoId } = useParams();
  const { user } = useAuth();
  const { isSubscribed, toggleSubscribe } = useUI();
  const navigate = useNavigate();

  const [video, setVideo] = useState(null);
  const [relatedVideos, setRelatedVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [focusMode, setFocusMode] = useState(false);
  const [startTime, setStartTime] = useState(0);

  // Authenticated student actions
  const [bookmarked, setBookmarked] = useState(false);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);
  const [playlists, setPlaylists] = useState([]);
  const [showPlaylistMenu, setShowPlaylistMenu] = useState(false);
  const [newPlaylistTitle, setNewPlaylistTitle] = useState("");
  const [playlistMessage, setPlaylistMessage] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    setShowPlaylistMenu(false);
    setPlaylistMessage("");
    setStartTime(0);

    api
      .get(`/videos/${youtubeVideoId}`)
      .then((res) => {
        setVideo(res.data.video);
        setRelatedVideos(res.data.relatedVideos || []);
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Video not found.");
      })
      .finally(() => setLoading(false));
  }, [youtubeVideoId]);

  // Log watch history + fetch bookmark/playlist status only when logged in
  useEffect(() => {
    if (!user || !youtubeVideoId) return;

    api.post(`/library/history/${youtubeVideoId}`).catch(() => {});

    api
      .get(`/library/status/${youtubeVideoId}`)
      .then((res) => {
        setBookmarked(Boolean(res.data.bookmarked));
      })
      .catch(() => {});

    api
      .get("/library/playlists")
      .then((res) => setPlaylists(res.data.playlists || []))
      .catch(() => {});
  }, [user, youtubeVideoId]);

  const handleToggleSubscribe = () => {
    if (!user) {
      navigate("/login");
      return;
    }
    toggleSubscribe(video.channel);
  };

  const handleToggleBookmark = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    setBookmarkLoading(true);
    try {
      const res = await api.post(`/library/bookmarks/${youtubeVideoId}`);
      setBookmarked(Boolean(res.data.bookmarked));
    } catch {
      // ignore silently
    } finally {
      setBookmarkLoading(false);
    }
  };

  const handleAddToPlaylist = async (playlistId) => {
    if (!user) {
      navigate("/login");
      return;
    }
    setPlaylistMessage("");
    try {
      const res = await api.post(`/library/playlists/${playlistId}/videos`, {
        youtubeVideoId,
      });
      setPlaylistMessage(res.data.message || "Added to playlist.");
      const updated = await api.get("/library/playlists");
      setPlaylists(updated.data.playlists || []);
    } catch (err) {
      setPlaylistMessage(err.response?.data?.message || "Could not add video.");
    }
  };

  const handleCreateAndAdd = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate("/login");
      return;
    }
    const title = newPlaylistTitle.trim();
    if (!title) return;

    try {
      const createRes = await api.post("/library/playlists", { title });
      const newPlaylist = createRes.data.playlist;
      setNewPlaylistTitle("");
      await handleAddToPlaylist(newPlaylist.id);
    } catch (err) {
      setPlaylistMessage(err.response?.data?.message || "Could not create playlist.");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[var(--bg-primary)] text-[var(--text-secondary)]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Loading video...
      </div>
    );
  }

  if (error || !video) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 text-center">
        <p className="mb-4 text-red-500">{error || "Video not found."}</p>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--bg-secondary)] px-4 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
      </main>
    );
  }

  const subscribed = video.channel ? isSubscribed(video.channel.name) : false;

  return (
    <main className={`mx-auto px-4 py-6 sm:px-6 ${focusMode ? "max-w-5xl" : "max-w-7xl"}`}>
      <div className="mb-4 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        <button
          type="button"
          onClick={() => setFocusMode((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
            focusMode
              ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-500"
              : "border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          }`}
        >
          {focusMode ? (
            <>
              <Minimize2 className="h-3.5 w-3.5" />
              Exit Focus Mode
            </>
          ) : (
            <>
              <Maximize2 className="h-3.5 w-3.5" />
              Focus Mode
            </>
          )}
        </button>
      </div>

      <div className={`grid grid-cols-1 gap-6 ${focusMode ? "" : "lg:grid-cols-3"}`}>
        {/* Left: Player & Details */}
        <div className={focusMode ? "" : "lg:col-span-2"}>
          <div className="aspect-video w-full overflow-hidden rounded-xl border border-[var(--border-color)] bg-black">
            <iframe
              className="h-full w-full"
              src={`https://www.youtube.com/embed/${video.youtubeVideoId}?rel=0&modestbranding=1${
                startTime > 0 ? `&start=${startTime}&autoplay=1` : ""
              }`}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>

          {/* Title & Metadata */}
          <div className="mt-4">
            <h1 className="text-xl font-bold leading-snug text-[var(--text-primary)] sm:text-2xl">
              {video.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-4">
              <div className="flex flex-wrap items-center gap-2.5 text-sm text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">
                  {video.channel?.name || "Unknown Channel"}
                </span>

                {video.channel && (
                  <button
                    type="button"
                    onClick={handleToggleSubscribe}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                      user && subscribed
                        ? "bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                        : "bg-[var(--chip-active-bg)] text-[var(--chip-active-text)] hover:opacity-90"
                    }`}
                  >
                    {user && subscribed ? "Subscribed" : "Subscribe"}
                  </button>
                )}

                {video.category?.name && (
                  <Link
                    to={`/category/${video.category.slug}`}
                    className="rounded-md bg-blue-500/10 px-2.5 py-0.5 text-xs font-medium text-blue-500 hover:bg-blue-500/20"
                  >
                    {video.category.name}
                  </Link>
                )}

                {video.eduScore != null && (
                  <span
                    title="Educational filter score"
                    className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-500"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Edu Score: {Number(video.eduScore).toFixed(0)}
                  </span>
                )}
              </div>

              {/* Action Buttons (Gated behind login) */}
              {user ? (
                <div className="relative flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleBookmark}
                    disabled={bookmarkLoading}
                    className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                      bookmarked
                        ? "border-blue-500/60 bg-blue-500/15 text-blue-500"
                        : "border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    {bookmarked ? (
                      <>
                        <BookmarkCheck className="h-4 w-4" />
                        Bookmarked
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-4 w-4" />
                        Bookmark
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowPlaylistMenu((prev) => !prev)}
                    className="flex items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-1.5 text-sm font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
                  >
                    <ListPlus className="h-4 w-4" />
                    Save to Playlist
                  </button>

                  {showPlaylistMenu && (
                    <div className="absolute right-0 top-11 z-30 w-72 rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-3 shadow-xl">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                        Your Playlists
                      </p>

                      {playlists.length === 0 ? (
                        <p className="mb-2 text-xs text-[var(--text-secondary)]">
                          No playlists yet. Create one below.
                        </p>
                      ) : (
                        <div className="mb-3 max-h-40 space-y-1 overflow-y-auto">
                          {playlists.map((pl) => {
                            const alreadyIn = pl.videos?.some(
                              (pv) => pv.video?.youtubeVideoId === youtubeVideoId
                            );
                            return (
                              <button
                                key={pl.id}
                                type="button"
                                onClick={() => handleAddToPlaylist(pl.id)}
                                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm text-[var(--text-primary)] transition hover:bg-[var(--bg-secondary)]"
                              >
                                <span className="truncate">{pl.title}</span>
                                {alreadyIn && (
                                  <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <form
                        onSubmit={handleCreateAndAdd}
                        className="flex gap-1.5 border-t border-[var(--border-color)] pt-2.5"
                      >
                        <input
                          type="text"
                          value={newPlaylistTitle}
                          onChange={(e) => setNewPlaylistTitle(e.target.value)}
                          placeholder="New playlist name"
                          className="flex-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:border-blue-500 focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="flex items-center justify-center rounded-lg bg-blue-600 px-2.5 py-1.5 text-white hover:bg-blue-500"
                          title="Create and add"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </form>

                      {playlistMessage && (
                        <p className="mt-2 text-xs text-emerald-500">{playlistMessage}</p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to="/login"
                  className="rounded-full border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  Log in to bookmark, take notes &amp; ask doubts
                </Link>
              )}
            </div>

            {/* Timestamped Notes + Doubts (logged-in users only) */}
            {user && (
              <StudyTools
                youtubeVideoId={video.youtubeVideoId}
                videoTitle={video.title}
                userId={user.id || user.email}
                userName={user.name || "Student"}
                onSeek={(seconds) => setStartTime(seconds)}
              />
            )}

            {/* Description */}
            {video.description && !focusMode && (
              <div className="mt-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4">
                <h2 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                  About this lesson
                </h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-primary)]">
                  {video.description}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Related Study Videos (Hidden in Focus Mode) */}
        {!focusMode && (
          <aside>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              Related Study Videos
            </h2>

            {relatedVideos.length === 0 ? (
              <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4 text-sm text-[var(--text-secondary)]">
                Search more topics to populate related study videos.
              </div>
            ) : (
              <div className="space-y-3">
                {relatedVideos.map((rv) => (
                  <Link
                    key={rv.id}
                    to={`/watch/${rv.youtubeVideoId}`}
                    className="group flex gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/50 p-2 transition hover:bg-[var(--bg-hover)]"
                  >
                    <div className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-lg bg-[var(--bg-secondary)]">
                      <img
                        src={rv.thumbnailUrl}
                        alt={rv.title}
                        className="h-full w-full object-cover"
                      />
                      {rv.durationSeconds > 0 && (
                        <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 text-[10px] font-medium text-white">
                          {formatDuration(rv.durationSeconds)}
                        </span>
                      )}
                    </div>
                    <div className="flex min-w-0 flex-col justify-center">
                      <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-[var(--text-primary)] group-hover:text-blue-500">
                        {rv.title}
                      </h3>
                      <p className="mt-1 truncate text-[11px] text-[var(--text-secondary)]">
                        {rv.channel?.name}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </aside>
        )}
      </div>
    </main>
  );
}