import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "../../shared/api/http";
import { RecordingPage } from "./RecordingPage";

const mockQuery = vi.hoisted(() => vi.fn());
vi.mock("../challenges/queries", () => ({ useChallengeQuery: mockQuery }));

function openPage() {
  const router = createMemoryRouter([{ path: "/retos/:challengeId/grabar", element: <RecordingPage /> }, { path: "/", element: <p>Catalog</p> }], { initialEntries: ["/retos/test/grabar"] });
  render(<RouterProvider router={router} />);
}

beforeEach(() => mockQuery.mockReset());

describe("Recording destination", () => {
  it("shows challenge metadata and a locked microphone action", () => {
    mockQuery.mockReturnValue({ isPending: false, isError: false, data: { id: "test", title: "Reto de prueba", description: "Describe una idea", language: "ES", durationSeconds: 75 } });
    openPage();
    expect(screen.getByRole("heading", { name: "Reto de prueba" })).toBeDefined();
    expect(screen.getByRole("timer", { name: "Tiempo restante" }).textContent).toBe("01:15");
    expect((screen.getByRole("button", { name: "Permitir micrófono" }) as HTMLButtonElement).disabled).toBe(true);
    expect(mockQuery).toHaveBeenCalledWith("test");
  });
  it("shows a recoverable missing challenge", () => {
    mockQuery.mockReturnValue({ isPending: false, isError: true, error: new ApiClientError(404, "Not found") });
    openPage();
    expect(screen.getByRole("alert").textContent).toBe("No encontramos este reto");
    expect(screen.getByRole("link", { name: "Volver al catálogo" })).toBeDefined();
  });
  it("shows loading status", () => {
    mockQuery.mockReturnValue({ isPending: true });
    openPage();
    expect(screen.getByRole("status").textContent).toBe("Cargando reto…");
  });
});