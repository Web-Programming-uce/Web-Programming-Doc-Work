import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { axe } from "vitest-axe";
import { afterEach, expect, it, vi } from "vitest";
import {
  Badge, Button, Card, Checkbox, Modal, ProgressRing, RankBadge, Select, Skeleton, Spinner,
  TextField, TimerDisplay, Toast, ToastRegion,
} from "@skillcheck/ui";

// JSDOM exposes the dialog element but does not implement its top-layer methods.
Object.defineProperties(HTMLDialogElement.prototype, {
  showModal: {
    configurable: true,
    value(this: HTMLDialogElement) { this.open = true; },
  },
  close: {
    configurable: true,
    value(this: HTMLDialogElement) { this.open = false; },
  },
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("traps Tab in both directions and restores the opener after a native Escape request", async () => {
  const user = userEvent.setup();
  const onOpenChange = vi.fn();
  function Scenario() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button onClick={() => setOpen(true)}>Open editor</button>
        <Modal title="Edit challenge" open={open} onOpenChange={(next) => { onOpenChange(next); setOpen(next); }}
          closeLabel={null}>
          <TextField label="Challenge" />
          <button disabled>Unavailable</button>
          <button hidden>Hidden</button>
          <button>Save changes</button>
        </Modal>
        <button>Background action</button>
      </>
    );
  }
  render(<StrictMode><Scenario /></StrictMode>);
  const opener = screen.getByRole("button", { name: "Open editor" });
  await user.click(opener);
  const dialog = screen.getByRole<HTMLDialogElement>("dialog", { name: "Edit challenge" });
  expect(dialog.open).toBe(true);
  expect(dialog.getAttribute("aria-modal")).toBe("true");
  const first = within(dialog).getByRole("textbox", { name: "Challenge" });
  const last = within(dialog).getByRole("button", { name: "Save changes" });
  expect(document.activeElement).toBe(first);
  await user.tab();
  expect(document.activeElement).toBe(last);
  await user.tab();
  expect(document.activeElement).toBe(first);
  await user.tab({ shift: true });
  expect(document.activeElement).toBe(last);

  const cancel = new Event("cancel", { cancelable: true });
  fireEvent(dialog, cancel);
  expect(cancel.defaultPrevented).toBe(true);
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  expect(dialog.open).toBe(false);
  expect(document.activeElement).toBe(opener);
});

it("focuses the title for a dialog without tabbable elements and restores focus on unmount", () => {
  const opener = document.createElement("button");
  document.body.append(opener);
  opener.focus();
  try {
    const { unmount } = render(
      <StrictMode><Modal title="Please wait" open onOpenChange={vi.fn()} closeLabel={null}>
        <p>Preparing the challenge.</p>
      </Modal></StrictMode>,
    );
    const dialog = screen.getByRole("dialog", { name: "Please wait" });
    const heading = within(dialog).getByRole("heading", { name: "Please wait" });
    expect(document.activeElement).toBe(heading);
    fireEvent.keyDown(heading, { key: "Tab" });
    fireEvent.keyDown(heading, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(heading);
    unmount();
    expect(document.activeElement).toBe(opener);
  } finally {
    opener.remove();
  }
});

it("lets the consumer choose alertdialog focus and handle an accessible close request", async () => {
  const user = userEvent.setup();
  const onOpenChange = vi.fn();
  const keepRef = createRef<HTMLButtonElement>();
  render(
    <Modal title="Discard recording?" role="alertdialog" open initialFocusRef={keepRef}
      description="Your unsaved audio will be lost." onOpenChange={onOpenChange}>
      <button ref={keepRef}>Keep editing</button>
    </Modal>,
  );
  const dialog = screen.getByRole<HTMLDialogElement>("alertdialog", {
    name: "Discard recording?", description: "Your unsaved audio will be lost.",
  });
  expect(document.activeElement).toBe(keepRef.current);
  await user.click(within(dialog).getByRole("button", { name: "Close dialog" }));
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  expect(dialog.open).toBe(true);
});

it("returns focus to a replacement mounted in the closing commit", async () => {
  const user = userEvent.setup();
  const target = createRef<HTMLButtonElement>();
  function Scenario() {
    const [open, setOpen] = useState(false);
    const [closedOnce, setClosedOnce] = useState(false);
    return (
      <>
        {closedOnce
          ? <button key="review" ref={target}>Resume review</button>
          : <button key="opener" onClick={() => setOpen(true)}>Open review</button>}
        <Modal open={open} title="Review" returnFocusRef={target} onOpenChange={(next) => {
          setOpen(next);
          setClosedOnce(!next);
        }} />
      </>
    );
  }
  render(<Scenario />);
  await user.click(screen.getByRole("button", { name: "Open review" }));
  fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Resume review" })));
});

it("allows native reverse navigation from the last unchecked radio in a group", () => {
  render(
    <Modal open title="Language" onOpenChange={vi.fn()} closeLabel={null}>
      <button>Before</button>
      <label><input type="radio" name="language" />Spanish</label>
      <label><input type="radio" name="language" />English</label>
      <button>After</button>
    </Modal>,
  );
  const lastRadio = screen.getByRole("radio", { name: "English" });
  lastRadio.focus();
  const reverseTab = new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true });
  fireEvent(lastRadio, reverseTab);
  expect(reverseTab.defaultPrevented).toBe(false);
});

it.each([
  ["success", "status"], ["warning", "status"], ["info", "status"], ["error", "alert"],
] as const)("announces %s once and keeps its dismiss control outside the live message", async (variant, role) => {
  const user = userEvent.setup();
  const onDismiss = vi.fn();
  render(<Toast message="Saved successfully" variant={variant} onDismiss={onDismiss} dismissLabel="Hide notice" />);

  const message = screen.getByRole(role);
  expect(message.textContent).toBe("Saved successfully");
  expect(message.closest("[data-variant]")?.getAttribute("data-variant")).toBe(variant);
  expect(within(message).queryByRole("button")).toBeNull();
  await user.tab();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Hide notice" }));
  await user.keyboard("{Enter}");
  expect(onDismiss).toHaveBeenCalledOnce();
});

it("maintains one live area per urgency and passes dismissals by ID", async () => {
  const user = userEvent.setup();
  const onDismiss = vi.fn();
  const { rerender } = render(<ToastRegion toasts={[]} onDismiss={onDismiss} />);
  const region = screen.getByRole("region", { name: "Notifications" });
  const status = within(region).getByRole("status");
  const alert = within(region).getByRole("alert");
  expect(status.textContent).toBe("");
  rerender(<ToastRegion onDismiss={onDismiss} toasts={[
    { id: "saved", message: "Saved", variant: "success", dismissLabel: "Dismiss saved message" },
    { id: "offline", message: "Connection lost", variant: "error" },
  ]} />);
  expect(within(region).getAllByRole("status")).toEqual([status]);
  expect(within(region).getAllByRole("alert")).toEqual([alert]);
  expect(status.textContent).toBe("Saved");
  expect(alert.textContent).toBe("Connection lost");
  expect(within(region).getAllByText("Saved").filter((el) => !el.closest("[aria-hidden=true]"))).toHaveLength(1);
  expect(within(region).getByRole("button", { name: "Dismiss notification", description: "Connection lost" })).toBeTruthy();
  await user.click(within(region).getByRole("button", {
    name: "Dismiss saved message", description: "Saved",
  }));
  expect(onDismiss).toHaveBeenCalledExactlyOnceWith("saved");
});

it("exposes a mounted standalone toast message as a live region update", () => {
  vi.useFakeTimers();
  render(<Toast message="Saved" />);
  const status = screen.getByRole("status");
  expect(status.querySelector("[aria-hidden=true]")?.textContent).toBe("Saved");
  act(() => vi.runAllTimers());
  expect(status.querySelector("[aria-hidden=true]")).toBeNull();
  expect(status.textContent).toBe("Saved");
});

it("pauses opt-in toast timeouts during focus and hover, and clears them on unmount", () => {
  vi.useFakeTimers();
  const onDismiss = vi.fn();
  const { rerender, unmount } = render(<Toast message="Saved" onDismiss={onDismiss} durationMs={2000} />);
  const button = screen.getByRole("button", { name: "Dismiss notification" });
  const toast = button.parentElement!;
  fireEvent.mouseEnter(toast);
  act(() => vi.advanceTimersByTime(3000));
  expect(onDismiss).not.toHaveBeenCalled();
  fireEvent.mouseLeave(toast);
  act(() => button.focus());
  act(() => vi.advanceTimersByTime(3000));
  expect(onDismiss).not.toHaveBeenCalled();
  act(() => button.blur());
  act(() => vi.advanceTimersByTime(2000));
  expect(onDismiss).toHaveBeenCalledOnce();
  rerender(<Toast message="Saved again" onDismiss={onDismiss} durationMs={2000} />);
  unmount();
  act(() => vi.runAllTimers());
  expect(onDismiss).toHaveBeenCalledOnce();
});

it("has no axe violations in the component catalog or in an open alertdialog", async () => {
  const { container, rerender } = render(
    <main>
      <Card>
        <h1>Challenge controls</h1>
        <Button>Start</Button><Button loading>Saving</Button>
        <TextField label="Email" type="email" error="Enter a valid email." />
        <Select label="Language"><option>Spanish</option></Select>
        <Checkbox label="Remember my choice" helpText="Only on this device." />
        <Badge variant="success">Completed</Badge><RankBadge rank="gold" />
        <Skeleton /><Spinner />
        <ProgressRing label="Progress" value={25} /><TimerDisplay label="Timer" seconds={90} />
        <Toast message="Updated" onDismiss={vi.fn()} />
        <ToastRegion toasts={[{ id: "notice", message: "Challenge ready" }]} onDismiss={vi.fn()} />
      </Card>
    </main>,
  );
  expect((await axe(container)).violations).toEqual([]);
  rerender(
    <Modal title="Discard draft?" role="alertdialog" open description="You will lose your changes."
      onOpenChange={vi.fn()}>
      <Button variant="danger">Discard</Button>
    </Modal>,
  );
  expect((await axe(container)).violations).toEqual([]);
});
