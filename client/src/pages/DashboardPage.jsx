import { useEffect, useState } from "react";
import {
  Bookmark,
  History,
  FolderOpen,
  Plus,
  Trash2,
  Loader2,
} from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import VideoCard from "../components/video/VideoCard";

export default function DashboardPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("bookmarks");
  const [bookmarks, setBookmarks] = useState([]);
  const [history, setHistory] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [newTitle, setNewTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadLibrary = async () => {
    setLoading(true);
    setError("");
    try {
      const [bmRes, histRes, plRes] = await Promise.all([
        api.get("/library/bookmarks"),
        api.get("/library/history"),
        api.get("/library/playlists"),
      ]);
      setBookmarks(bmRes.data.bookmarks || []);
      setHistory(histRes.data.history || []);
      setPlaylists(plRes.data.playlists || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load your study library.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLibrary();
  }, []);

  const handleCreatePlaylist = async (e) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    setError("");
    try {
      await api.post("/library/playlists", { title });
      setNewTitle("");
      loadLibrary();
    } catch (err) {
      setError(err.response?.data?.message || "Could not create playlist.");
    }
  };

  const handleDeletePlaylist = async (playlistId) => {
    setError("");
    try {
      await api.delete(`/library/playlists/${playlistId}`);
      setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete playlist.");
    }
  };

  const handleRemoveFromPlaylist = async (playlistId, youtubeVideoId) => {
    setError("");
    try {
      await api.delete(`/library/playlists/${playlistId}/videos/${youtubeVideoId}`);
      loadLibrary();
    } catch (err) {
      setError(err.response?.data?.message || "Could not remove video from playlist.");
    }
  };

  const tabs = [
    { id: "bookmarks", label: `Bookmarks (${bookmarks.length})`, icon: Bookmark },
    { id: "history", label: `History (${history.length})`, icon: History },
    { id: "playlists", label: `Playlists (${playlists.length})`, icon: FolderOpen },
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Study Dashboard</h1>
        <p className="mt-1 text-sm text-gray-400">
          Welcome back, {user?.name}. Track your saved lessons, history, and playlists.
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-gray-800 pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition ${
                isActive
                  ? "bg-blue-600 text-white"
                  : "bg-gray-900 text-gray-300 hover:bg-gray-800 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-gray-400">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Loading your library...
        </div>
      ) : (
        <>
          {/* BOOKMARKS */}
          {activeTab === "bookmarks" &&
            (bookmarks.length === 0 ? (
              <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-8 text-center text-gray-400">
                No bookmarks yet. Open any video and click <strong>Bookmark</strong> to save it here.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {bookmarks.map((item) => (
                  <VideoCard key={item.id} video={item.video} />
                ))}
              </div>
            ))}

          {/* HISTORY */}
          {activeTab === "history" &&
            (history.length === 0 ? (
              <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-8 text-center text-gray-400">
                Your watch history is empty. Start watching a lesson to track it here.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {history.map((item) => (
                  <VideoCard key={item.id} video={item.video} />
                ))}
              </div>
            ))}

          {/* PLAYLISTS */}
          {activeTab === "playlists" && (
            <div className="space-y-6">
              <form onSubmit={handleCreatePlaylist} className="flex max-w-md gap-2">
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Create a new study playlist..."
                  className="flex-1 rounded-lg border border-gray-700 bg-gray-900 px-3.5 py-2 text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
                >
                  <Plus className="h-4 w-4" />
                  Create
                </button>
              </form>

              {playlists.length === 0 ? (
                <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-8 text-center text-gray-400">
                  No playlists yet. Create one above to organize your courses.
                </div>
              ) : (
                playlists.map((pl) => (
                  <div
                    key={pl.id}
                    className="rounded-xl border border-gray-800 bg-gray-900/60 p-5"
                  >
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-semibold text-white">{pl.title}</h2>
                        <p className="text-xs text-gray-400">
                          {pl.videos?.length || 0} video(s)
                        </p>
                      </div>
                      <button
                        onClick={() => handleDeletePlaylist(pl.id)}
                        className="flex items-center gap-1 rounded-lg border border-gray-700 px-2.5 py-1 text-xs text-gray-400 transition hover:border-red-500/60 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>

                    {pl.videos?.length === 0 ? (
                      <p className="text-sm text-gray-500">
                        No videos added yet. Open a video and click <strong>Save to Playlist</strong>.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {pl.videos.map((pv) => (
                          <div key={pv.id} className="relative flex flex-col">
                            <VideoCard video={pv.video} />
                            <button
                              onClick={() =>
                                handleRemoveFromPlaylist(pl.id, pv.video.youtubeVideoId)
                              }
                              className="mt-1.5 self-end text-xs text-gray-400 hover:text-red-400"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}