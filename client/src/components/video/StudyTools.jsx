import { useEffect, useState } from "react";
import {
  NotebookPen,
  Trash2,
  Download,
  HelpCircle,
  MessageSquare,
  Clock,
} from "lucide-react";

function parseTimestampToSeconds(input) {
  const parts = input.trim().split(":").map(Number);
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return parts[0] || 0;
}

function formatSeconds(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export default function StudyTools({
  youtubeVideoId,
  videoTitle = "StudyTube Lesson",
  userId,
  userName = "Student",
  onSeek,
}) {
  const notesKey = `studytube-notes-${userId}-${youtubeVideoId}`;
  const doubtsKey = `studytube-doubts-${youtubeVideoId}`;

  // Notes state
  const [noteTimestamp, setNoteTimestamp] = useState("00:00");
  const [noteText, setNoteText] = useState("");
  const [notes, setNotes] = useState(() => {
    try {
      const saved = localStorage.getItem(notesKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Doubts state
  const [doubtTimestamp, setDoubtTimestamp] = useState("00:00");
  const [doubtText, setDoubtText] = useState("");
  const [replyDrafts, setReplyDrafts] = useState({});
  const [doubts, setDoubts] = useState(() => {
    try {
      const saved = localStorage.getItem(doubtsKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      setNotes(JSON.parse(localStorage.getItem(notesKey) || "[]"));
    } catch {
      setNotes([]);
    }
  }, [notesKey]);

  useEffect(() => {
    try {
      setDoubts(JSON.parse(localStorage.getItem(doubtsKey) || "[]"));
    } catch {
      setDoubts([]);
    }
  }, [doubtsKey]);

  useEffect(() => {
    localStorage.setItem(notesKey, JSON.stringify(notes));
  }, [notes, notesKey]);

  useEffect(() => {
    localStorage.setItem(doubtsKey, JSON.stringify(doubts));
  }, [doubts, doubtsKey]);

  // Note handlers
  const handleAddNote = (e) => {
    e.preventDefault();
    const trimmed = noteText.trim();
    if (!trimmed) return;
    const seconds = parseTimestampToSeconds(noteTimestamp);
    setNotes((prev) =>
      [
        ...prev,
        {
          id: Date.now(),
          timestampSeconds: seconds,
          text: trimmed,
        },
      ].sort((a, b) => a.timestampSeconds - b.timestampSeconds)
    );
    setNoteText("");
  };

  const handleDeleteNote = (id) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  // Export notes as a clean Markdown cheat sheet
  const handleExportMarkdown = () => {
    if (notes.length === 0) return;
    const lines = [
      `# ${videoTitle}`,
      `> Exported from StudyTube`,
      ``,
      `## Timestamped Notes`,
      ``,
      ...notes.map(
        (n) =>
          `- **[${formatSeconds(n.timestampSeconds)}](https://www.youtube.com/watch?v=${youtubeVideoId}&t=${n.timestampSeconds}s)** — ${n.text}`
      ),
      ``,
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${youtubeVideoId}-notes.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Doubt handlers
  const handleAddDoubt = (e) => {
    e.preventDefault();
    const trimmed = doubtText.trim();
    if (!trimmed) return;
    const seconds = parseTimestampToSeconds(doubtTimestamp);
    setDoubts((prev) =>
      [
        ...prev,
        {
          id: Date.now(),
          author: userName,
          timestampSeconds: seconds,
          content: trimmed,
          replies: [],
        },
      ].sort((a, b) => a.timestampSeconds - b.timestampSeconds)
    );
    setDoubtText("");
  };

  const handleAddReply = (doubtId, e) => {
    e.preventDefault();
    const text = (replyDrafts[doubtId] || "").trim();
    if (!text) return;
    setDoubts((prev) =>
      prev.map((d) =>
        d.id === doubtId
          ? {
              ...d,
              replies: [
                ...d.replies,
                { id: Date.now(), author: userName, content: text },
              ],
            }
          : d
      )
    );
    setReplyDrafts((prev) => ({ ...prev, [doubtId]: "" }));
  };

  return (
    <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Timestamped Notes + Cheat Sheet Export */}
      <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
            <NotebookPen className="h-4 w-4 text-blue-500" />
            Lecture Notes ({notes.length})
          </h3>
          <button
            type="button"
            onClick={handleExportMarkdown}
            disabled={notes.length === 0}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-primary)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)] disabled:opacity-40"
          >
            <Download className="h-3 w-3" />
            Export .md
          </button>
        </div>

        <form onSubmit={handleAddNote} className="mb-3 flex gap-2">
          <input
            type="text"
            value={noteTimestamp}
            onChange={(e) => setNoteTimestamp(e.target.value)}
            placeholder="MM:SS"
            className="w-16 rounded-lg border border-[var(--border-color)] bg-[var(--bg-input)] px-2 py-1.5 text-center font-mono text-xs text-[var(--text-primary)] focus:border-blue-500 focus:outline-none"
          />
          <input
            type="text"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="e.g. Merge sort is O(n log n)"
            className="flex-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-500"
          >
            Save
          </button>
        </form>

        {notes.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">
            No notes yet. Add a timestamped note and export as a Markdown cheat sheet anytime.
          </p>
        ) : (
          <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
            {notes.map((n) => (
              <div
                key={n.id}
                className="flex items-start justify-between gap-2 rounded-lg bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs"
              >
                <div className="flex items-start gap-2">
                  <button
                    type="button"
                    onClick={() => onSeek?.(n.timestampSeconds)}
                    className="shrink-0 rounded bg-blue-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-blue-500 hover:bg-blue-500/25"
                    title="Jump to this second"
                  >
                    {formatSeconds(n.timestampSeconds)}
                  </button>
                  <p className="text-[var(--text-primary)]">{n.text}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteNote(n.id)}
                  className="shrink-0 text-[var(--text-secondary)] hover:text-red-500"
                  title="Delete note"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Timestamped Doubts (Contextual Q&A) */}
      <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4">
        <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
          <HelpCircle className="h-4 w-4 text-amber-500" />
          Timestamped Doubts ({doubts.length})
        </h3>

        <form onSubmit={handleAddDoubt} className="mb-3 flex gap-2">
          <input
            type="text"
            value={doubtTimestamp}
            onChange={(e) => setDoubtTimestamp(e.target.value)}
            placeholder="MM:SS"
            className="w-16 rounded-lg border border-[var(--border-color)] bg-[var(--bg-input)] px-2 py-1.5 text-center font-mono text-xs text-[var(--text-primary)] focus:border-amber-500 focus:outline-none"
          />
          <input
            type="text"
            value={doubtText}
            onChange={(e) => setDoubtText(e.target.value)}
            placeholder="Pin a doubt at this exact moment..."
            className="flex-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:border-amber-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-amber-500"
          >
            Pin
          </button>
        </form>

        {doubts.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">
            Stuck somewhere? Pin a doubt to the exact minute so other students can jump right to it.
          </p>
        ) : (
          <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
            {doubts.map((d) => (
              <div
                key={d.id}
                className="rounded-lg bg-[var(--bg-primary)] p-2.5 text-xs"
              >
                <div className="flex items-start gap-2">
                  <button
                    type="button"
                    onClick={() => onSeek?.(d.timestampSeconds)}
                    className="inline-flex shrink-0 items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-500 hover:bg-amber-500/25"
                    title="Jump to doubt timestamp"
                  >
                    <Clock className="h-2.5 w-2.5" />
                    {formatSeconds(d.timestampSeconds)}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="text-[var(--text-primary)]">{d.content}</p>
                    <p className="mt-0.5 text-[10px] text-[var(--text-secondary)]">
                      Asked by {d.author}
                    </p>
                  </div>
                </div>

                {d.replies.length > 0 && (
                  <div className="mt-2 space-y-1 border-l-2 border-[var(--border-color)] pl-2.5">
                    {d.replies.map((r) => (
                      <p key={r.id} className="text-[11px] text-[var(--text-secondary)]">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {r.author}:
                        </span>{" "}
                        {r.content}
                      </p>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => handleAddReply(d.id, e)}
                  className="mt-2 flex gap-1.5"
                >
                  <input
                    type="text"
                    value={replyDrafts[d.id] || ""}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [d.id]: e.target.value }))
                    }
                    placeholder="Reply..."
                    className="flex-1 rounded border border-[var(--border-color)] bg-[var(--bg-input)] px-2 py-1 text-[11px] text-[var(--text-primary)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded bg-[var(--bg-secondary)] px-2 py-1 text-[10px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                  >
                    <MessageSquare className="h-2.5 w-2.5" />
                    Reply
                  </button>
                </form>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}