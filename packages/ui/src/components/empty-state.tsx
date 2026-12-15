import type { ReactNode } from "react";

export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

/** Empty state with one primary action (spec M12 §6). */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="grid justify-items-center gap-3 px-6 py-12 text-center">
      <h2 className="m-0">{title}</h2>
      {description ? <p className="m-0 text-text-muted">{description}</p> : null}
      {action}
    </div>
  );
}
