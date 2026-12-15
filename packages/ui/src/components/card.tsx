import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../utils/cn";

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  title?: ReactNode;
}

/** Surface container with tokenized padding/radius/shadow (spec M12 §6). */
export function Card({ title, className, children, ...props }: CardProps) {
  return (
    <section className={cn("rounded-panel border border-border bg-surface p-[clamp(22px,4vw,36px)] shadow-subtle", className)} {...props}>
      {title ? <h2 className="m-0 mb-3">{title}</h2> : null}
      {children}
    </section>
  );
}
