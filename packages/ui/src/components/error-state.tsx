import type { ReactNode } from "react";

export interface ErrorStateProps {
  message: string;
  /** Recovery action (retry etc.). */
  action?: ReactNode;
}

/** Recoverable error with an action (spec M12 §6). */
export function ErrorState({ message, action }: ErrorStateProps) {
  return (
    <div className="grid justify-items-center gap-3 px-6 py-12 text-center" role="alert">
      <p className="m-0 w-full rounded-control bg-danger/10 px-3 py-2.5 text-left text-danger">{message}</p>
      {action}
    </div>
  );
}
