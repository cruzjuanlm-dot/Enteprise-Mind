export function Skeleton({
  rows = 6,
  className = "",
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={`v2-skeleton ${className}`.trim()} role="status" aria-live="polite" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <div className="v2-skeleton-row" key={index}>
          <span className="v2-skeleton-bar sm" />
          <span className="v2-skeleton-bar" />
          <span className="v2-skeleton-bar md" />
        </div>
      ))}
    </div>
  );
}
