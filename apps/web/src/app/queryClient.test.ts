
import {
  describe,
  expect,
  it,
} from "vitest";

import { shouldRetry } from "./queryClient";

import {
  ApiClientError,
  NetworkError,
  TimeoutError,
} from "../shared/api/http";

describe("Query retry policy", () => {
  it("retries network errors", () => {
    expect(
      shouldRetry(0, new NetworkError()),
    ).toBe(true);
  });

  it.each([500, 502, 503, 504])(
    "retries HTTP %s errors",
    (status) => {
      expect(
        shouldRetry(
          0,
          new ApiClientError(status, "Server error"),
        ),
      ).toBe(true);
    },
  );

  it.each([400, 401, 403, 404, 409])(
    "does not retry HTTP %s errors",
    (status) => {
      expect(
        shouldRetry(
          0,
          new ApiClientError(status, "Client error"),
        ),
      ).toBe(false);
    },
  );

  it("does not retry timeout errors", () => {
    expect(
      shouldRetry(0, new TimeoutError()),
    ).toBe(false);
  });

  it("does not retry unknown errors", () => {
    expect(
      shouldRetry(0, new Error("Unknown error")),
    ).toBe(false);
  });

  it("limits automatic retries", () => {
    expect(
      shouldRetry(1, new NetworkError()),
    ).toBe(true);

    expect(
      shouldRetry(2, new NetworkError()),
    ).toBe(false);
  });
});
