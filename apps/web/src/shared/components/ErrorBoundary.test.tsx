
import {
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";

import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { ErrorBoundary } from "./ErrorBoundary";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Error boundary", () => {
  it("renders its children when no error occurs", () => {
    render(
      <ErrorBoundary>
        <p>Healthy component</p>
      </ErrorBoundary>,
    );

    expect(
      screen.getByText("Healthy component"),
    ).toBeTruthy();
  });

  it("shows a fallback when a child throws", () => {
    vi.spyOn(console, "error")
      .mockImplementation(() => {});

    function BrokenComponent(): never {
        throw new Error("Test rendering error");
    }

    render(
      <ErrorBoundary>
        <BrokenComponent />
      </ErrorBoundary>,
    );

    expect(
      screen.getByRole("alert"),
    ).toBeTruthy();

    expect(
      screen.getByRole("button", {
        name: "Reintentar",
      }),
    ).toBeTruthy();
  });

  it("recovers when the user retries", () => {
    vi.spyOn(console, "error")
      .mockImplementation(() => {});

    let shouldFail = true;

    function RecoverableComponent() {
      if (shouldFail) {
        throw new Error("Temporary rendering error");
      }

      return <p>Component recovered</p>;
    }

    render(
      <ErrorBoundary>
        <RecoverableComponent />
      </ErrorBoundary>,
    );

    shouldFail = false;

    fireEvent.click(
      screen.getByRole("button", {
        name: "Reintentar",
      }),
    );

    expect(
      screen.getByText("Component recovered"),
    ).toBeTruthy();

    expect(
      screen.queryByRole("alert"),
    ).toBeNull();
  });
});
