import { useEffect, useState } from "react";
import {
  Shield,
  Users,
  Video,
  Tv,
  KeyRound,
  Check,
  X,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import api from "../../api/axios";

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [channels, setChannels] = useState([]);
  const [keywords, setKeywords] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Add keyword form state
  const [newKeyword, setNewKeyword] = useState("");
  const [newType, setNewType] = useState("ALLOW");
  const [newWeight, setNewWeight] = useState(3);

  const loadAdminData = async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, chRes, kwRes, vidRes] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/channels"),
        api.get("/admin/keywords"),
        api.get("/admin/videos"),
      ]);
      setStats(statsRes.data.stats);
      setChannels(chRes.data.channels || []);
      setKeywords(kwRes.data.keywords || []);
      setVideos(vidRes.data.videos || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load admin data. Ensure you are logged in as an ADMIN."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  /* ---- Channel Actions ---- */
  const handleChannelStatus = async (id, status) => {
    setError("");
    try {
      const res = await api.patch(`/admin/channels/${id}/status`, { status });
      setChannels((prev) =>
        prev.map((ch) => (ch.id === id ? { ...ch, status: res.data.channel.status } : ch))
      );
      const statsRes = await api.get("/admin/stats");
      setStats(statsRes.data.stats);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update channel status.");
    }
  };

  /* ---- Keyword Actions ---- */
  const handleAddKeyword = async (e) => {
    e.preventDefault();
    const trimmed = newKeyword.trim();
    if (!trimmed) return;
    setError("");
    try {
      await api.post("/admin/keywords", {
        keyword: trimmed,
        type: newType,
        weight: Number(newWeight),
      });
      setNewKeyword("");
      setNewWeight(3);
      loadAdminData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not add keyword.");
    }
  };

  const handleToggleKeyword = async (id) => {
    setError("");
    try {
      const res = await api.patch(`/admin/keywords/${id}/toggle`);
      setKeywords((prev) =>
        prev.map((kw) => (kw.id === id ? res.data.keyword : kw))
      );
    } catch (err) {
      setError(err.response?.data?.message || "Could not toggle keyword.");
    }
  };

  const handleDeleteKeyword = async (id) => {
    setError("");
    try {
      await api.delete(`/admin/keywords/${id}`);
      setKeywords((prev) => prev.filter((kw) => kw.id !== id));
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete keyword.");
    }
  };

  /* ---- Video Moderation ---- */
  const handleToggleVideo = async (id, currentStatus) => {
    const nextStatus = currentStatus === "ACTIVE" ? "HIDDEN" : "ACTIVE";
    setError("");
    try {
      const res = await api.patch(`/admin/videos/${id}/moderation`, {
        moderationStatus: nextStatus,
      });
      setVideos((prev) => prev.map((v) => (v.id === id ? res.data.video : v)));
    } catch (err) {
      setError(err.response?.data?.message || "Could not update video status.");
    }
  };

  const tabs = [
    { id: "overview", label: "Overview", icon: Shield },
    { id: "channels", label: `Channels (${channels.length})`, icon: Tv },
    { id: "keywords", label: `Keywords (${keywords.length})`, icon: KeyRound },
    { id: "videos", label: `Videos (${videos.length})`, icon: Video },
  ];

  const statusBadge = (status) => {
    if (status === "APPROVED" || status === "ACTIVE" || status === "ALLOW") {
      return "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";
    }
    if (status === "REJECTED" || status === "HIDDEN" || status === "BLOCK") {
      return "bg-red-500/10 text-red-400 border-red-500/30";
    }
    return "bg-amber-500/10 text-amber-400 border-amber-500/30";
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-blue-400">
          <Shield className="h-4 w-4" />
          Moderation Panel
        </div>
        <h1 className="mt-1 text-2xl font-bold text-white">Admin Console</h1>
        <p className="mt-1 text-sm text-gray-400">
          Manage trusted channels, educational filter keywords, and video visibility.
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
          Loading moderation data...
        </div>
      ) : (
        <>
          {/* OVERVIEW */}
          {activeTab === "overview" && stats && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { label: "Total Users", value: stats.totalUsers, icon: Users },
                { label: "Total Videos", value: stats.totalVideos, icon: Video },
                { label: "Total Channels", value: stats.totalChannels, icon: Tv },
                { label: "Pending Channels", value: stats.pendingChannels, icon: Shield },
                { label: "Active Keywords", value: stats.activeKeywords, icon: KeyRound },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.label}
                    className="rounded-xl border border-gray-800 bg-gray-900/70 p-5"
                  >
                    <div className="flex items-center justify-between text-gray-400">
                      <span className="text-xs font-medium uppercase tracking-wide">
                        {card.label}
                      </span>
                      <Icon className="h-4 w-4 text-blue-400" />
                    </div>
                    <p className="mt-2 text-3xl font-bold text-white">{card.value}</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* CHANNELS */}
          {activeTab === "channels" && (
            <div className="overflow-x-auto rounded-xl border border-gray-800 bg-gray-900/60">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-800 text-xs uppercase text-gray-400">
                  <tr>
                    <th className="px-4 py-3">Channel</th>
                    <th className="px-4 py-3">Videos</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {channels.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                        No channels found yet.
                      </td>
                    </tr>
                  ) : (
                    channels.map((ch) => (
                      <tr key={ch.id} className="hover:bg-gray-800/40">
                        <td className="px-4 py-3 font-medium text-white">{ch.name}</td>
                        <td className="px-4 py-3 text-gray-300">{ch._count?.videos || 0}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadge(
                              ch.status
                            )}`}
                          >
                            {ch.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => handleChannelStatus(ch.id, "APPROVED")}
                              className="flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-400 hover:bg-emerald-500/20"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve
                            </button>
                            <button
                              onClick={() => handleChannelStatus(ch.id, "REJECTED")}
                              className="flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-xs text-red-400 hover:bg-red-500/20"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* KEYWORDS */}
          {activeTab === "keywords" && (
            <div className="space-y-5">
              <form
                onSubmit={handleAddKeyword}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-800 bg-gray-900/60 p-4"
              >
                <input
                  type="text"
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  placeholder="Keyword (e.g. tutorial, prank)..."
                  className="min-w-[220px] flex-1 rounded-lg border border-gray-700 bg-gray-950 px-3.5 py-2 text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none"
                />
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                  className="rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="ALLOW">ALLOW</option>
                  <option value="BLOCK">BLOCK</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={newWeight}
                  onChange={(e) => setNewWeight(e.target.value)}
                  title="Weight (1-10)"
                  className="w-20 rounded-lg border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
                >
                  <Plus className="h-4 w-4" />
                  Add Rule
                </button>
              </form>

              <div className="overflow-x-auto rounded-xl border border-gray-800 bg-gray-900/60">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-gray-800 text-xs uppercase text-gray-400">
                    <tr>
                      <th className="px-4 py-3">Keyword</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Weight</th>
                      <th className="px-4 py-3">State</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {keywords.map((kw) => (
                      <tr key={kw.id} className="hover:bg-gray-800/40">
                        <td className="px-4 py-3 font-medium text-white">{kw.keyword}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadge(
                              kw.type
                            )}`}
                          >
                            {kw.type}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-300">{kw.weight}</td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleToggleKeyword(kw.id)}
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              kw.isActive
                                ? "bg-blue-500/15 text-blue-400"
                                : "bg-gray-800 text-gray-500"
                            }`}
                          >
                            {kw.isActive ? "Active" : "Disabled"}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => handleDeleteKeyword(kw.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-700 px-2.5 py-1 text-xs text-gray-400 hover:border-red-500/60 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIDEOS */}
          {activeTab === "videos" && (
            <div className="overflow-x-auto rounded-xl border border-gray-800 bg-gray-900/60">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-800 text-xs uppercase text-gray-400">
                  <tr>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Channel</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {videos.map((v) => (
                    <tr key={v.id} className="hover:bg-gray-800/40">
                      <td className="max-w-xs truncate px-4 py-3 font-medium text-white">
                        {v.title}
                      </td>
                      <td className="px-4 py-3 text-gray-300">{v.channel?.name}</td>
                      <td className="px-4 py-3 text-emerald-400">
                        {v.eduScore != null ? Number(v.eduScore).toFixed(0) : "-"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadge(
                            v.moderationStatus
                          )}`}
                        >
                          {v.moderationStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleToggleVideo(v.id, v.moderationStatus)}
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-700 px-2.5 py-1 text-xs text-gray-200 hover:border-blue-500 hover:text-white"
                        >
                          {v.moderationStatus === "ACTIVE" ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              Hide
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              Restore
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </main>
  );
}