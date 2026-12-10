import { useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { Button } from "./Button";
import { componentClass } from "./className";

interface ModalBaseProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children?: ReactNode;
  className?: string;
  closeLabel?: string | null;
  initialFocusRef?: RefObject<HTMLElement | null>;
  returnFocusRef?: RefObject<HTMLElement | null>;
}

export type ModalProps = ModalBaseProps & (
  | { role?: "dialog"; description?: ReactNode }
  | { role: "alertdialog"; description: string }
);

const focusable = "a[href], button, input:not([type=hidden]), select, textarea, iframe, summary, [tabindex], [contenteditable=true]";

function isVisible(element: HTMLElement, dialog: HTMLDialogElement): boolean {
  if (element.closest("[hidden], [inert], [aria-hidden=true]") || getComputedStyle(element).visibility !== "visible") {
    return false;
  }
  if (element.checkVisibility) return element.checkVisibility();

  for (let parent: HTMLElement | null = element; parent && parent !== dialog; parent = parent.parentElement) {
    if (getComputedStyle(parent).display === "none") return false;
  }
  return true;
}

function tabStops(dialog: HTMLDialogElement, focused: Element | null = null, reverse = false): HTMLElement[] {
  const tabOrder = (element: HTMLElement) => element.tabIndex > 0 ? element.tabIndex : Number.MAX_SAFE_INTEGER;
  const candidates = [...dialog.querySelectorAll<HTMLElement>(focusable)].filter((element) =>
    (element.tabIndex >= 0 || (element.isContentEditable && !element.hasAttribute("tabindex"))) &&
    !element.matches(":disabled") && isVisible(element, dialog),
  ).sort((a, b) => tabOrder(a) - tabOrder(b));

  return candidates.filter((element) => {
    if (!(element instanceof HTMLInputElement) || element.type !== "radio" || !element.name) return true;
    const group = candidates.filter((peer): peer is HTMLInputElement =>
      peer instanceof HTMLInputElement && peer.type === "radio" && peer.name === element.name && peer.form === element.form,
    );
    // An unchecked radio group can be entered from either direction.
    const selected = group.find((peer) => peer.checked) ?? group.find((peer) => peer === focused);
    return (selected ?? (reverse ? group.at(-1) : group[0])) === element;
  });
}

export function Modal({
  open, onOpenChange, title, role = "dialog", description, closeLabel = "Close dialog",
  initialFocusRef, returnFocusRef, className, children,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const descriptionId = useId();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    const active = dialog.ownerDocument.activeElement;
    if (active instanceof HTMLElement && !dialog.contains(active)) openerRef.current = active;
    const opener = openerRef.current;
    dialog.showModal();
    const preferred = initialFocusRef?.current;
    if (preferred && dialog.contains(preferred)) preferred.focus();
    if (!preferred || dialog.ownerDocument.activeElement !== preferred) {
      const initial = tabStops(dialog)[0] ?? headingRef.current;
      initial?.focus();
    }

    return () => {
      if (dialog.open) dialog.close();
      if (returnFocusRef) {
        // The replacement may acquire its ref during the same commit.
        queueMicrotask(() => {
          if (dialog.open) return;
          const target = returnFocusRef.current?.isConnected ? returnFocusRef.current : opener;
          if (target?.isConnected) target.focus({ preventScroll: true });
        });
      } else if (opener?.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [open, initialFocusRef, returnFocusRef]);

  function trapTab(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.defaultPrevented || event.key !== "Tab" || !event.currentTarget.open) return;
    const dialog = event.currentTarget;
    if (event.target instanceof Element && event.target.closest("dialog") !== dialog) return;
    const current = dialog.ownerDocument.activeElement;
    const stops = tabStops(dialog, current);
    const boundary = event.shiftKey ? stops[0] : stops.at(-1);

    if (!boundary || current === boundary || current === headingRef.current || current === dialog) {
      event.preventDefault();
      const destinations = tabStops(dialog, null, event.shiftKey);
      const next = event.shiftKey ? destinations.at(-1) : destinations[0];
      (next ?? headingRef.current)?.focus();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      hidden={!open}
      className={componentClass("sc-ui-modal", className)}
      role={role}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onKeyDown={trapTab}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onOpenChange(false);
      }}
      onClose={(event) => {
        if (event.target === event.currentTarget && open && !event.currentTarget.open) onOpenChange(false);
      }}
    >
      {open && (
        <>
          <h2 className="sc-ui-modal-title" id={titleId} ref={headingRef} tabIndex={-1}>{title}</h2>
          {description && <div id={descriptionId} className="sc-ui-modal-description">{description}</div>}
          {children && <div className="sc-ui-modal-content">{children}</div>}
          {closeLabel && <Button variant="secondary" onClick={() => onOpenChange(false)}>{closeLabel}</Button>}
        </>
      )}
    </dialog>
  );
}
