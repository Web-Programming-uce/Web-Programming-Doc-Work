import type { ComponentPropsWithoutRef } from "react";
import { componentClass } from "./className";

export type BadgeVariant = "neutral" | "success" | "warning" | "info" | "error";

export interface BadgeProps extends ComponentPropsWithoutRef<"span"> {
  variant?: BadgeVariant;
}

export function Badge({ variant = "neutral", className, ...props }: BadgeProps) {
  return <span {...props} className={componentClass("sc-ui-badge", className)} data-variant={variant} />;
}
