import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Sparkline } from "./Sparkline";

it("represents a single data point and provides an accessible data table", () => {
  render(<Sparkline points={[{ date: "2026-12-10", avg: 75 }]} />);
  expect(screen.getByRole("img", { name: "Progresión de puntajes" })).toBeDefined();
  const table = screen.getByRole("table", { name: "Progresión de puntajes por día" });
  expect(table.textContent).toContain("75");
});
it("handles missing and null score series without zeros", () => {
  const { rerender } = render(<Sparkline points={[]} />);
  expect(screen.getByText("No hay puntajes todavía.")).toBeDefined();
  rerender(<Sparkline points={[{ date: "2026-12-10", avg: null }]} />);
  expect(screen.queryByRole("img")).toBeNull();
  expect(screen.getByRole("cell", { name: "No disponible" })).toBeDefined();
});
