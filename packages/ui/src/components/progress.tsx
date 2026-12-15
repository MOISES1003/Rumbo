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
    <div className="ui-progress">
      <div className="progress-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={clamped}>
        <div className="progress-bar" style={{ width: `${clamped}%` }} />
      </div>
      {text ? <p className="ui-progress-text">{text}</p> : null}
    </div>
  );
}
