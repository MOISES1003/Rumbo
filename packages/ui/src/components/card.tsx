import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../utils/cn";

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  title?: ReactNode;
}

/** Surface container with tokenized padding/radius/shadow (spec M12 §6). */
export function Card({ title, className, children, ...props }: CardProps) {
  return (
    <section className={cn("ui-card", className)} {...props}>
      {title ? <h2 className="ui-card-title">{title}</h2> : null}
      {children}
    </section>
  );
}
