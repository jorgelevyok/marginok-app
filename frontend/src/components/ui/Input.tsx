import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { cn } from "../../lib/cn";
import { Field } from "./Field";
import { getFieldDescribedBy } from "./field-utils";
import styles from "./Control.module.css";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { id, label, hint, error, required, className, ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <Field
      id={inputId}
      label={label}
      hint={hint}
      error={error}
      required={required}
    >
      <input
        ref={ref}
        id={inputId}
        className={cn(styles.control, error && styles.invalid, className)}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={getFieldDescribedBy(inputId, hint, error)}
        {...props}
      />
    </Field>
  );
});
