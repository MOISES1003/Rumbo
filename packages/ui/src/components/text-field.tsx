import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "../utils/cn";

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

const inputClasses =
  "w-full min-h-[46px] rounded-control border border-border bg-surface px-[13px] text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-strong/40";

/** Labeled text input with inline error (Tailwind utilities over M12 tokens). */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(({ label, error, id, className, ...props }, ref) => (
  <div className="grid gap-[7px]">
    <label htmlFor={id} className="text-sm font-semibold">
      {label}
    </label>
    <input ref={ref} id={id} className={cn(inputClasses, className)} {...props} />
    {error ? (
      <p className="m-0 rounded-control bg-danger/10 px-3 py-2.5 text-danger" role="alert">
        {error}
      </p>
    ) : null}
  </div>
));
TextField.displayName = "TextField";
