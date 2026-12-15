import { forwardRef, type InputHTMLAttributes } from "react";

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

/** Labeled text input with inline error (uses .field styles from ../styles.css). */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(({ label, error, id, ...props }, ref) => (
  <div className="field">
    <label htmlFor={id}>{label}</label>
    <input ref={ref} id={id} {...props} />
    {error ? (
      <p className="form-error" role="alert">
        {error}
      </p>
    ) : null}
  </div>
));
TextField.displayName = "TextField";
