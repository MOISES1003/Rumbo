export interface ProgressProps {
  /** 0–100 */
  value: number;
  /** Accessible name for the progressbar. */
  label: string;
  /** Optional visible text companion (e.g. "3 de 5 (60%)"). */
  text?: string;
}

/** Progress bar always paired with text per spec M12 §6. */
export function Progress({ value, label, text }: ProgressProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  return (
    <div className="grid gap-2">
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-border" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={clamped}>
        <div className="h-full bg-primary transition-[width] duration-200 ease-out" style={{ width: `${clamped}%` }} />
      </div>
      {text ? <p className="m-0 text-sm text-text-muted">{text}</p> : null}
    </div>
  );
}
