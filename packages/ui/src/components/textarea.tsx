import { forwardRef, type TextareaHTMLAttributes } from "react";
import { cn } from "../utils/cn";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  help?: string;
}

const textareaClasses =
  "w-full min-h-[88px] resize-y rounded-control border border-border bg-surface p-3 text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-strong/40";

/** Labeled textarea with inline error (Tailwind utilities over M12 tokens). */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(({ label, error, help, id, className, ...props }, ref) => (
  <div className="grid gap-[7px]">
    <label htmlFor={id} className="text-sm font-semibold">
      {label}
    </label>
    <textarea ref={ref} id={id} className={cn(textareaClasses, className)} {...props} />
    {help ? <span className="text-text-muted">{help}</span> : null}
    {error ? (
      <p className="m-0 rounded-control bg-danger/10 px-3 py-2.5 text-danger" role="alert">
        {error}
      </p>
    ) : null}
  </div>
));
Textarea.displayName = "Textarea";
