import { forwardRef, type SelectHTMLAttributes } from "react";
import { cn } from "../utils/cn";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
}

const selectClasses =
  "w-full min-h-[46px] rounded-control border border-border bg-surface px-[13px] text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-strong/40";

/** Labeled select with inline error (Tailwind utilities over M12 tokens). */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(({ label, error, id, className, children, ...props }, ref) => (
  <div className="grid gap-[7px]">
    <label htmlFor={id} className="text-sm font-semibold">
      {label}
    </label>
    <select ref={ref} id={id} className={cn(selectClasses, className)} {...props}>
      {children}
    </select>
    {error ? (
      <p className="m-0 rounded-control bg-danger/10 px-3 py-2.5 text-danger" role="alert">
        {error}
      </p>
    ) : null}
  </div>
));
Select.displayName = "Select";
