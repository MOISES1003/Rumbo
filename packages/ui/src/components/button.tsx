import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "../utils/cn";

export type ButtonVariant = "primary" | "secondary" | "danger";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "inline-flex min-h-[46px] items-center justify-center rounded-control border-0 bg-primary px-4 font-bold text-white hover:bg-primary-strong disabled:cursor-wait disabled:opacity-65",
  secondary:
    "inline-flex min-h-[46px] items-center justify-center rounded-control border-0 bg-surface-muted px-4 font-bold text-text hover:bg-border disabled:cursor-wait disabled:opacity-65",
  danger:
    "inline-flex min-h-[42px] items-center justify-center rounded-control border border-danger/25 bg-transparent px-3.5 font-bold text-danger hover:bg-danger/10 disabled:cursor-wait disabled:opacity-65",
};

/** Base button (design tokens via Tailwind theme in apps/web/tailwind.config.cjs). */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ variant = "primary", className, type = "button", ...props }, ref) => (
  <button ref={ref} type={type} className={cn(variantClasses[variant], className)} {...props} />
));
Button.displayName = "Button";
