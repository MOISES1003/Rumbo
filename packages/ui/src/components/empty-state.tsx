import type { ReactNode } from "react";

export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

/** Empty state with one primary action (spec M12 §6). */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="ui-state">
      <h2>{title}</h2>
      {description ? <p className="muted">{description}</p> : null}
      {action}
    </div>
  );
}
