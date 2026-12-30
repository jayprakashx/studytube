import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { formatDuration } from "../../utils/formatDuration";

export default function VideoCard({ video }) {
  return (
    <Link to={`/watch/${video.youtubeVideoId}`} className="group flex flex-col">
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[var(--bg-secondary)]">
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          loading="lazy"
          className="h-full w-full object-cover transition duration-200 group-hover:scale-[1.02]"
        />
        {video.durationSeconds > 0 && (
          <span className="absolute bottom-1.5 right-1.5 rounded bg-black/85 px-1.5 py-0.5 text-xs font-medium text-white">
            {formatDuration(video.durationSeconds)}
          </span>
        )}
      </div>

      <div className="mt-2.5 flex flex-col px-0.5">
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-[var(--text-primary)]">
          {video.title}
        </h3>
        <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">
          {video.channel?.name || "Unknown Channel"}
        </p>
        <div className="mt-1 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          {video.category?.name && <span>{video.category.name}</span>}
          {video.eduScore != null && (
            <span className="inline-flex items-center gap-0.5 text-emerald-500">
              <ShieldCheck className="h-3.5 w-3.5" />
              {Number(video.eduScore).toFixed(0)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}