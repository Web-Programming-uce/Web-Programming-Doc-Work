import type { ComponentPropsWithoutRef } from "react";
import { componentClass } from "./className";

export type CardProps = ComponentPropsWithoutRef<"div">;

export function Card({ className, ...props }: CardProps) {
  return <div {...props} className={componentClass("sc-ui-card", className)} />;
}
