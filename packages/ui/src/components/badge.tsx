import type { HTMLAttributes } from "react";
import { cn } from "../utils/cn";

/** Short status label; never replaces an explanation (spec M12 §6). */
export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn("inline-flex items-center rounded-full bg-surface-muted px-2 py-0.5 text-[0.85rem] font-bold text-primary-strong", className)}
      {...props}
    />
  );
}
