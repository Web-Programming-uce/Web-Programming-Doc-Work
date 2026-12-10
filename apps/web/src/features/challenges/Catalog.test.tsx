
import {
  act,
  fireEvent,
  screen,
  within,
} from "@testing-library/react";

import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { http, HttpResponse } from "msw/http";

import { Catalog } from "./Catalog";
import { server } from "../../test/mocks/server";
import { renderWithProviders } from "../../test/renderWithProviders";
import { useUIStore } from "../../stores/uiStore";

const challenge = {
  id: "test-challenge",
  title: "Presenta tu proyecto",
  description: "Explica el problema y cómo lo resolviste.",
  language: "ES",
  durationSeconds: 75,
};

describe("Challenge catalog", () => {
  it("shows loading and renders the catalog returned by the same-origin API", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "");

    let requestedUrl = "";

    server.use(
      http.get("*/api/v1/challenges", ({ request }) => {
        requestedUrl = request.url;

        return HttpResponse.json([challenge]);
      }),
    );

    renderWithProviders(<Catalog />);

    expect(
      screen.getByRole("status").textContent,
    ).toContain("Cargando");

    const card = await screen.findByRole("article", {
      name: challenge.title,
    });

    expect(
      new URL(requestedUrl).pathname,
    ).toBe("/api/v1/challenges");

    expect(
      within(card).getByText(challenge.description),
    ).toBeTruthy();

    expect(
      within(card).getByText("Español"),
    ).toBeTruthy();

    expect(
      within(card)
        .getByText("75 segundos")
        .getAttribute("datetime"),
    ).toBe("PT75S");

    expect(
      within(card)
        .getByRole("link", { name: "Practicar" })
        .getAttribute("href"),
    ).toBe(`/retos/${challenge.id}/grabar`);

    expect(
      screen.getByRole("status").textContent,
    ).toBe("1 reto disponible");
  });

  it("uses the configured native API origin and renders an empty catalog", async () => {
    vi.stubEnv(
      "VITE_API_BASE_URL",
      "https://gateway.example/",
    );

    let requestedUrl = "";

    server.use(
      http.get(
        "https://gateway.example/api/v1/challenges",
        ({ request }) => {
          requestedUrl = request.url;

          return HttpResponse.json([]);
        },
      ),
    );

    renderWithProviders(<Catalog />);

    await screen.findByRole("heading", {
      name: "Aún no hay retos disponibles",
    });

    expect(requestedUrl).toBe(
      "https://gateway.example/api/v1/challenges",
    );

    expect(
      screen.queryByRole("article"),
    ).toBeNull();
  });

  it("offers retry after an HTTP failure and renders the recovered response", async () => {
    let requests = 0;

    server.use(
      http.get("*/api/v1/challenges", () => {
        requests += 1;

        if (requests === 1) {
          return HttpResponse.json(
            { message: "Service unavailable" },
            { status: 503 },
          );
        }

        return HttpResponse.json([challenge]);
      }),
    );

    renderWithProviders(<Catalog />);

    expect(
      await screen.findByRole("alert"),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Reintentar",
      }),
    );

    expect(
      await screen.findByRole("article", {
        name: challenge.title,
      }),
    ).toBeTruthy();

    expect(
      screen.queryByRole("alert"),
    ).toBeNull();

    expect(requests).toBe(2);
  });

  it("rejects a response outside the challenge contract", async () => {
    server.use(
      http.get("*/api/v1/challenges", () => {
        return HttpResponse.json([
          {
            ...challenge,
            durationSeconds: 91,
          },
        ]);
      }),
    );

    renderWithProviders(<Catalog />);

    expect(
      await screen.findByRole("alert"),
    ).toBeTruthy();

    expect(
      screen.queryByRole("article"),
    ).toBeNull();
  });

  it("aborts the request when the catalog unmounts", () => {
    const fetchCatalog = vi.fn<
      (url: string, options: RequestInit) => Promise<Response>
    >(
      () => new Promise(() => {}),
    );

    vi.stubGlobal("fetch", fetchCatalog);

    const { unmount } = renderWithProviders(
      <Catalog />,
    );

    const signal =
      fetchCatalog.mock.calls[0]?.[1].signal;

    expect(signal?.aborted).toBe(false);

    unmount();

    expect(signal?.aborted).toBe(true);
  });

  it("filters challenges using the global language preference", async () => {
    server.use(
      http.get("*/api/v1/challenges", () => {
        return HttpResponse.json([challenge]);
      }),
    );

    renderWithProviders(<Catalog />);

    await screen.findByRole("article", {
      name: challenge.title,
    });

    act(() => {
      useUIStore.getState().setLanguage("EN");
    });

    expect(
      screen.getByRole("heading", {
        name: "Aún no hay retos disponibles",
      }),
    ).toBeTruthy();

    expect(
      screen.queryByRole("article"),
    ).toBeNull();

    act(() => {
      useUIStore.getState().setLanguage("ES");
    });

    expect(
      screen.getByRole("article", {
        name: challenge.title,
      }),
    ).toBeTruthy();
  });
});
