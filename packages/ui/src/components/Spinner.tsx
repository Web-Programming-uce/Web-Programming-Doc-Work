import { componentClass } from "./className";

export type SpinnerSize = "sm" | "md" | "lg";

export interface SpinnerProps {
  size?: SpinnerSize;
  className?: string;
}

export function Spinner({ size = "md", className }: SpinnerProps) {
  return <span aria-hidden="true" data-size={size} className={componentClass("sc-ui-spinner", className)} />;
}
