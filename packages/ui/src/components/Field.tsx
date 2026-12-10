import { useId, type ReactNode } from "react";

export interface FieldProps {
  label: ReactNode;
  helpText?: ReactNode;
  error?: string;
}

export function useField(id: string | undefined, describedBy: string | undefined, helpText: ReactNode, error?: string) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const helpId = helpText || helpText === 0 ? `${fieldId}-help` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const descriptions = [describedBy, helpId, errorId].filter(Boolean).join(" ");

  return { fieldId, helpId, errorId, descriptions: descriptions || undefined };
}

interface FieldMessagesProps {
  helpText?: ReactNode;
  helpId?: string;
  error?: string;
  errorId?: string;
}

export function FieldMessages({ helpText, helpId, error, errorId }: FieldMessagesProps) {
  return (
    <>
      {helpId && <div className="sc-ui-field-help" id={helpId}>{helpText}</div>}
      {errorId && <div className="sc-ui-field-error" id={errorId}>{error}</div>}
    </>
  );
}
