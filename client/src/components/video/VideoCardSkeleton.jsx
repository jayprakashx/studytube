export default function VideoCardSkeleton() {
  return (
    <div className="flex animate-pulse flex-col">
      {/* Thumbnail placeholder */}
      <div className="aspect-video w-full rounded-xl bg-[var(--bg-secondary)]" />

      {/* Metadata placeholder */}
      <div className="mt-2.5 flex flex-col gap-2 px-0.5">
        <div className="h-4 w-11/12 rounded bg-[var(--bg-secondary)]" />
        <div className="h-4 w-2/3 rounded bg-[var(--bg-secondary)]" />
        <div className="mt-0.5 h-3 w-1/3 rounded bg-[var(--bg-secondary)]" />
      </div>
    </div>
  );
}