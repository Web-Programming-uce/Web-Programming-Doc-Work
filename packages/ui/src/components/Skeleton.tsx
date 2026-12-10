import type { CSSProperties } from "react";
import { componentClass } from "./className";

export type SkeletonVariant = "text" | "block" | "circle";

export interface SkeletonProps {
  variant?: SkeletonVariant;
  className?: string;
  style?: CSSProperties;
}

export function Skeleton({ variant = "text", className, style }: SkeletonProps) {
  return <span aria-hidden="true" data-variant={variant} className={componentClass("sc-ui-skeleton", className)} style={style} />;
}
