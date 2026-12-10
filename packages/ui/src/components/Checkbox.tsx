import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { componentClass } from "./className";
import { FieldMessages, useField, type FieldProps } from "./Field";

export interface CheckboxProps extends Omit<ComponentPropsWithoutRef<"input">, "children" | "type">, FieldProps {}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, helpText, error, id, className, "aria-describedby": describedBy, "aria-invalid": invalid, ...props },
  ref,
) {
  const { fieldId, descriptions, helpId, errorId } = useField(id, describedBy, helpText, error);
  return (
    <div className="sc-ui-field">
      <label className="sc-ui-checkbox-label" htmlFor={fieldId}>
        <input
          {...props}
          ref={ref}
          type="checkbox"
          id={fieldId}
          className={componentClass("sc-ui-checkbox", className)}
          aria-invalid={error ? true : invalid}
          aria-describedby={descriptions}
        />
        {label}
      </label>
      <FieldMessages helpText={helpText} helpId={helpId} error={error} errorId={errorId} />
    </div>
  );
});
