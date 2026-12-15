import type { ReactNode } from "react";

export interface ErrorStateProps {
  message: string;
  /** Recovery action (retry etc.). */
  action?: ReactNode;
}

/** Recoverable error with an action (spec M12 §6). */
export function ErrorState({ message, action }: ErrorStateProps) {
  return (
    <div className="ui-state" role="alert">
      <p className="form-error">{message}</p>
      {action}
    </div>
  );
}
