import type { HTMLAttributes } from "react";
import { cn } from "../utils/cn";

/** Short status label; never replaces an explanation (spec M12 §6). */
export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("ui-badge", className)} {...props} />;
}
