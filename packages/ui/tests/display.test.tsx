import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { Badge, Card, ProgressRing, RankBadge, Skeleton, Spinner, TimerDisplay } from "@skillcheck/ui";

afterEach(cleanup);

it("renders a customizable card without replacing consumer headings", () => {
  render(<Card className="challenge" id="card"><h2>Interview</h2></Card>);
  const heading = screen.getByRole("heading", { name: "Interview", level: 2 });
  expect(heading.parentElement?.id).toBe("card");
  expect(heading.parentElement?.classList.contains("challenge")).toBe(true);
});

it.each(["neutral", "success", "warning", "info", "error"] as const)("renders a %s badge", (variant) => {
  render(<Badge variant={variant}>Draft</Badge>);
  expect(screen.getByText("Draft").dataset.variant).toBe(variant);
});

it.each([
  ["iron", "Iron"], ["bronze", "Bronze"], ["silver", "Silver"], ["gold", "Gold"],
  ["platinum", "Platinum"], ["diamond", "Diamond"],
] as const)("gives %s a visible label and decorative icon", (rank, label) => {
  const { container } = render(<RankBadge rank={rank} />);
  expect(screen.getByText(label).closest("[data-rank]")?.getAttribute("data-rank")).toBe(rank);
  expect(container.querySelector('svg[aria-hidden="true"]')).toBeTruthy();
});

it("keeps decorative loading visuals out of the accessibility tree", () => {
  const { container } = render(<><Skeleton variant="circle" /><Spinner size="lg" /></>);
  expect(container.querySelector('[data-variant="circle"]')?.getAttribute("aria-hidden")).toBe("true");
  expect(container.querySelector('[data-size="lg"]')?.getAttribute("aria-hidden")).toBe("true");
  expect(screen.queryByRole("status")).toBeNull();
});

it.each([
  [-1, 0, 100, 0, "0%"], [100, 0, 100, 100, "100%"], [101, 0, 100, 100, "100%"],
  [50, 20, 80, 50, "50%"], [Number.NaN, 20, 80, 20, "0%"],
  [50, 100, 100, 50, "50%"], [50, Number.NaN, Infinity, 50, "50%"],
] as const)("exposes normalized progress for %s in %s..%s", (value, min, max, expected, text) => {
  const { container } = render(<ProgressRing value={value} min={min} max={max} label="Evaluation" />);
  const ring = screen.getByRole("progressbar", { name: "Evaluation" });
  expect(ring.getAttribute("aria-valuemin")).toBe(String(Number.isFinite(max - min) && max > min ? min : 0));
  expect(ring.getAttribute("aria-valuemax")).toBe(String(Number.isFinite(max - min) && max > min ? max : 100));
  expect(ring.getAttribute("aria-valuenow")).toBe(String(expected));
  expect(screen.getByText(text)).toBeTruthy();
  expect(container.querySelector("svg")?.hasAttribute("viewBox")).toBe(true);
});

it.each([[0, "00:00"], [59, "00:59"], [60, "01:00"], [6001.9, "100:01"], [-1, "00:00"], [NaN, "00:00"]])(
  "formats %s seconds and stays quiet by default",
  (seconds, expected) => {
    render(<TimerDisplay seconds={seconds} label="Recording time" />);
    const timer = screen.getByRole("timer", { name: "Recording time" });
    expect(timer.textContent).toBe(expected);
    expect(timer.getAttribute("aria-live")).toBe("off");
    expect(screen.queryByRole("status")).toBeNull();
  },
);

it("makes optional timer announcements at intervals and when a countdown reaches zero", () => {
  const display = (seconds: number) => (
    <TimerDisplay seconds={seconds} label="Recording" announceEverySeconds={5}
      formatAnnouncement={(remaining) => `${remaining} seconds remaining`} />
  );
  const { rerender } = render(display(60));
  const status = screen.getByRole("status");
  expect(status.textContent).toBe("");
  rerender(display(59));
  expect(status.textContent).toBe("");
  rerender(display(55));
  expect(status.textContent).toBe("55 seconds remaining");
  rerender(display(54));
  expect(status.textContent).toBe("55 seconds remaining");
  rerender(display(2));
  expect(status.textContent).toBe("2 seconds remaining");
  rerender(display(0));
  expect(status.textContent).toBe("0 seconds remaining");
});
