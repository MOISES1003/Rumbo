import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "../utils/cn";

export type ButtonVariant = "primary" | "secondary" | "danger";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: "button",
  secondary: "button secondary",
  danger: "danger-button",
};

/** Base button (design tokens in ../styles.css). */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ variant = "primary", className, type = "button", ...props }, ref) => (
  <button ref={ref} type={type} className={cn(variantClasses[variant], className)} {...props} />
));
Button.displayName = "Button";
