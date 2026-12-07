import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Catalog } from "./Catalog";

const challenge = {
  id: "test-challenge",
  title: "Presenta tu proyecto",
  description: "Explica el problema y cómo lo resolviste.",
  language: "ES",
  durationSeconds: 75,
};

const badChallenge = { ...challenge, durationSeconds: 91 };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("challenge catalog", () => {
  it("shows loading and renders the catalog returned by the same-origin API", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "");
    let resolveResponse!: (response: Response) => void;
    const fetchCatalog = vi.fn(() => new Promise<Response>((resolve) => { resolveResponse = resolve; }));
    vi.stubGlobal("fetch", fetchCatalog);
    render(<Catalog />);

    expect(screen.getByRole("status").textContent).toContain("Cargando");
    expect(fetchCatalog).toHaveBeenCalledWith("/api/v1/challenges", expect.objectContaining({
      headers: { Accept: "application/json" },
      signal: expect.any(AbortSignal),
    }));

    resolveResponse(Response.json([challenge]));
    const card = await screen.findByRole("article", { name: challenge.title });
    expect(within(card).getByText(challenge.description)).toBeTruthy();
    expect(within(card).getByText("Español").textContent).toBe("Español");
    expect(within(card).getByText("75 segundos").getAttribute("datetime")).toBe("PT75S");
    expect(screen.getByRole("status").textContent).toBe("1 reto disponible");
  });

  it("uses the configured native API origin and renders an empty catalog", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "https://gateway.example/");
    const fetchCatalog = vi.fn().mockResolvedValue(Response.json([]));
    vi.stubGlobal("fetch", fetchCatalog);
    render(<Catalog />);

    await screen.findByRole("heading", { name: "Aún no hay retos disponibles" });
    expect(fetchCatalog).toHaveBeenCalledWith("https://gateway.example/api/v1/challenges", expect.anything());
    expect(screen.queryByRole("article")).toBeNull();
  });

  it("offers retry after an HTTP failure and renders the recovered response", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json([challenge])));
    render(<Catalog />);

    expect(await screen.findByRole("alert")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByRole("article", { name: challenge.title })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("rejects a response outside the Sprint 2 contract", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([badChallenge])));
    render(<Catalog />);

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.queryByRole("article")).toBeNull();
  });

  it("aborts the request when the catalog unmounts", () => {
    const fetchCatalog = vi.fn<(url: string, options: RequestInit) => Promise<Response>>(
      () => new Promise(() => {}),
    );
    vi.stubGlobal("fetch", fetchCatalog);
    const { unmount } = render(<Catalog />);
    const signal = fetchCatalog.mock.calls[0]?.[1].signal;
    expect(signal?.aborted).toBe(false);
    unmount();
    expect(signal?.aborted).toBe(true);
  });
});