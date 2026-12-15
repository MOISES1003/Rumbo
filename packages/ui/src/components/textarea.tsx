import { forwardRef, type TextareaHTMLAttributes } from "react";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

/** Labeled textarea with inline error (uses .field styles from ../styles.css). */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(({ label, error, id, ...props }, ref) => (
  <div className="field">
    <label htmlFor={id}>{label}</label>
    <textarea ref={ref} id={id} {...props} />
    {error ? (
      <p className="form-error" role="alert">
        {error}
      </p>
    ) : null}
  </div>
));
Textarea.displayName = "Textarea";
