
import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { http, HttpResponse } from "msw/http";

import { server } from "../../test/mocks/server";

import {
  apiFetch,
  ApiClientError,
  NetworkError,
  TimeoutError,
  setTokenGetter,
  getApiUrl,
} from "./http";

afterEach(() => {
  setTokenGetter(() => null);
  vi.useRealTimers();
});

describe("HTTP client", () => {
  it("builds a same-origin API URL", () => {
    vi.stubEnv("VITE_API_BASE_URL", "");

    expect(
      getApiUrl("/challenges"),
    ).toBe("/api/v1/challenges");
  });

  it("builds a native API URL", () => {
    vi.stubEnv(
      "VITE_API_BASE_URL",
      "https://gateway.example/",
    );

    expect(
      getApiUrl("/challenges"),
    ).toBe(
      "https://gateway.example/api/v1/challenges",
    );
  });

  it("returns JSON from a successful response", async () => {
    server.use(
      http.get("*/api/v1/example", () => {
        return HttpResponse.json({
          success: true,
        });
      }),
    );

    await expect(
      apiFetch("/example"),
    ).resolves.toEqual({
      success: true,
    });
  });

  it("maps HTTP errors and field errors", async () => {
    server.use(
      http.post("*/api/v1/example", () => {
        return HttpResponse.json(
          {
            message: "Validation failed",
            fieldErrors: [
              {
                field: "title",
                message: "Title is required",
              },
            ],
          },
          { status: 400 },
        );
      }),
    );

    await expect(
      apiFetch("/example", {
        method: "POST",
        body: {},
      }),
    ).rejects.toMatchObject({
      name: "ApiClientError",
      status: 400,
      message: "Validation failed",
      fieldErrors: [
        {
          field: "title",
          message: "Title is required",
        },
      ],
    });
  });

  it("adds the bearer token to authenticated requests", async () => {
    setTokenGetter(() => "synthetic-test-token");

    server.use(
      http.get(
        "*/api/v1/example",
        ({ request }) => {
          return HttpResponse.json({
            authorization:
              request.headers.get("Authorization"),
          });
        },
      ),
    );

    await expect(
      apiFetch("/example", {
        auth: true,
      }),
    ).resolves.toEqual({
      authorization: "Bearer synthetic-test-token",
    });
  });

  it("rejects authenticated requests without a token", async () => {
    await expect(
      apiFetch("/example", {
        auth: true,
      }),
    ).rejects.toBeInstanceOf(ApiClientError);
  });

  it("maps connection failures to NetworkError", async () => {
    server.use(
      http.get("*/api/v1/example", () => {
        return HttpResponse.error();
      }),
    );

    await expect(
      apiFetch("/example"),
    ).rejects.toBeInstanceOf(NetworkError);
  });

  it("maps a request timeout to TimeoutError", async () => {
    vi.useFakeTimers();

    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, options: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            options.signal?.addEventListener(
              "abort",
              () => {
                reject(
                  new DOMException(
                    "Aborted",
                    "AbortError",
                  ),
                );
              },
              { once: true },
            );
          }),
      ),
    );

    const request = apiFetch("/example");

    const assertion = expect(
      request,
    ).rejects.toBeInstanceOf(TimeoutError);

    await vi.advanceTimersByTimeAsync(15_000);

    await assertion;
  });

  it("accepts a response with no content", async () => {
    server.use(
      http.delete("*/api/v1/example", () => {
        return new HttpResponse(null, {
          status: 204,
        });
      }),
    );

    await expect(
      apiFetch("/example", {
        method: "DELETE",
      }),
    ).resolves.toBeUndefined();
  });
});
