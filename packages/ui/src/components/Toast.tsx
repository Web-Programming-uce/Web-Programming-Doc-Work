import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "./Button";
import { componentClass } from "./className";

export type ToastVariant = "success" | "warning" | "info" | "error";

export interface ToastProps {
  message: string;
  variant?: ToastVariant;
  className?: string;
  onDismiss?: () => void;
  dismissLabel?: string;
  durationMs?: number;
}

interface ToastItemProps extends ToastProps {
  announce: boolean;
}

function ToastItem({
  message, variant = "info", onDismiss, dismissLabel = "Dismiss notification", durationMs = 0,
  announce, className,
}: ToastItemProps) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [announcementReady, setAnnouncementReady] = useState(false);
  const messageId = useId();
  const dismiss = useRef(onDismiss);
  const canDismiss = onDismiss !== undefined;
  const paused = hovered || focused;

  useLayoutEffect(() => {
    dismiss.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!announce) return;
    // Expose the live region before making its initial message available to assistive technology.
    const timeout = window.setTimeout(() => setAnnouncementReady(true), 100);
    return () => window.clearTimeout(timeout);
  }, [announce]);

  useEffect(() => {
    if (paused || !canDismiss || durationMs <= 0 || !Number.isFinite(durationMs)) return;
    const timeout = window.setTimeout(() => dismiss.current?.(), Math.min(durationMs, 2_147_483_647));
    return () => window.clearTimeout(timeout);
  }, [canDismiss, durationMs, paused, message, variant]);

  return (
    <div
      className={componentClass("sc-ui-toast", className)}
      data-variant={variant}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      <div
        id={messageId}
        role={announce ? (variant === "error" ? "alert" : "status") : undefined}
        aria-hidden={announce ? undefined : true}
      >
        {announce && !announcementReady ? <span aria-hidden="true">{message}</span> : message}
      </div>
      {onDismiss && (
        <Button onClick={onDismiss} variant="ghost" size="sm" aria-describedby={messageId}>
          {dismissLabel}
        </Button>
      )}
    </div>
  );
}

export function Toast(props: ToastProps) {
  return <ToastItem {...props} announce />;
}

export interface ToastEntry extends Omit<ToastProps, "onDismiss"> {
  id: string;
}

export interface ToastRegionProps {
  toasts: readonly ToastEntry[];
  onDismiss?: (id: string) => void;
  label?: string;
  className?: string;
}

export function ToastRegion({ toasts, onDismiss, label = "Notifications", className }: ToastRegionProps) {
  const polite = toasts.filter(({ variant }) => variant !== "error");
  const urgent = toasts.filter(({ variant }) => variant === "error");

  return (
    <section aria-label={label} className={componentClass("sc-ui-toast-region", className)}>
      <div className="sc-ui-visually-hidden" role="status" aria-atomic="false" aria-relevant="additions text">
        {polite.map(({ id, message }) => <div key={id}>{message}</div>)}
      </div>
      <div className="sc-ui-visually-hidden" role="alert" aria-atomic="false" aria-relevant="additions text">
        {urgent.map(({ id, message }) => <div key={id}>{message}</div>)}
      </div>
      {toasts.map(({ id, ...props }) => (
        <ToastItem key={id} {...props} announce={false} onDismiss={onDismiss && (() => onDismiss(id))} />
      ))}
    </section>
  );
}
