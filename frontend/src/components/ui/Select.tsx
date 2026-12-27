import { forwardRef, useId, type SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../../lib/cn";
import { Field } from "./Field";
import { getFieldDescribedBy } from "./field-utils";
import styles from "./Control.module.css";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  hint?: string;
  error?: string;
  options: readonly SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    id,
    label,
    hint,
    error,
    required,
    options,
    placeholder,
    className,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <Field
      id={selectId}
      label={label}
      hint={hint}
      error={error}
      required={required}
    >
      <div className={styles.selectWrap}>
        <select
          ref={ref}
          id={selectId}
          className={cn(
            styles.control,
            styles.select,
            error && styles.invalid,
            className,
          )}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={getFieldDescribedBy(selectId, hint, error)}
          {...props}
        >
          {placeholder ? (
            <option value="" disabled={required}>
              {placeholder}
            </option>
          ) : null}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className={styles.selectIcon}
          size={16}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </div>
    </Field>
  );
});
