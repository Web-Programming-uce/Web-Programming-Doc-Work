import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { componentClass } from "./className";
import { FieldMessages, useField, type FieldProps } from "./Field";

export interface SelectProps extends ComponentPropsWithoutRef<"select">, FieldProps {}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, helpText, error, id, className, "aria-describedby": describedBy, "aria-invalid": invalid, ...props },
  ref,
) {
  const { fieldId, descriptions, helpId, errorId } = useField(id, describedBy, helpText, error);
  return (
    <div className="sc-ui-field">
      <label className="sc-ui-field-label" htmlFor={fieldId}>{label}</label>
      <select
        {...props}
        ref={ref}
        id={fieldId}
        className={componentClass("sc-ui-field-control", className)}
        aria-invalid={error ? true : invalid}
        aria-describedby={descriptions}
      />
      <FieldMessages helpText={helpText} helpId={helpId} error={error} errorId={errorId} />
    </div>
  );
});
