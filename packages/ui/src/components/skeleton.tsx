export interface SkeletonProps {
  /** Screen-reader loading description. */
  label: string;
  /** Approximate height in px, matching final content geometry (spec M12 §6). */
  height?: number;
}

/** Loading placeholder with final-content geometry (pulse disabled under reduced motion by app CSS). */
export function Skeleton({ label, height = 120 }: SkeletonProps) {
  return (
    <div role="status" aria-label={label}>
      <div className="animate-pulse rounded-card border border-border bg-surface-muted" style={{ minHeight: height }} aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
