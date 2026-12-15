import { forwardRef, type SelectHTMLAttributes } from "react";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
}

/** Labeled select with inline error (uses .field styles from ../styles.css). */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(({ label, error, id, children, ...props }, ref) => (
  <div className="field">
    <label htmlFor={id}>{label}</label>
    <select ref={ref} id={id} {...props}>
      {children}
    </select>
    {error ? (
      <p className="form-error" role="alert">
        {error}
      </p>
    ) : null}
  </div>
));
Select.displayName = "Select";
