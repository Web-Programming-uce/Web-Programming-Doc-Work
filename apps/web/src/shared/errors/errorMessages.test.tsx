import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ApiClientError, NetworkError, TimeoutError } from "../api/http";
import { useUIStore } from "../../stores/uiStore";
import { errorMessage, notifyRequestError } from "./errorMessages";
import { ToastRegion } from "./ToastRegion";

afterEach(() => {
  useUIStore.getState().clearToasts();
  vi.restoreAllMocks();
});

it.each([400, 401, 403, 404, 409, 413, 429, 500])("localizes status %i without exposing the response", (status) => {
  const error = new ApiClientError(status, "private details");
  expect(errorMessage(error, "ES")).not.toContain("private details");
  expect(errorMessage(error, "ES")).not.toBe(errorMessage(error, "EN"));
});

it("suppresses inline errors, deduplicates network errors and localizes timeouts", () => {
  useUIStore.getState().setLanguage("ES");
  const network = new NetworkError();
  notifyRequestError(network, true);
  expect(useUIStore.getState().toasts).toHaveLength(0);
  notifyRequestError(network);
  notifyRequestError(network);
  expect(useUIStore.getState().toasts).toHaveLength(1);
  expect(errorMessage(new TimeoutError(), "EN")).toContain("too long");
});

it("announces connectivity and cleans up the listeners", () => {
  const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
  const remove = vi.spyOn(window, "removeEventListener");
  const { unmount } = render(<ToastRegion />);
  online.mockReturnValue(false);
  act(() => { window.dispatchEvent(new Event("offline")); });
  expect(screen.getByText("Sin conexión")).toBeDefined();
  online.mockReturnValue(true);
  act(() => { window.dispatchEvent(new Event("online")); });
  expect(screen.queryByText("Sin conexión")).toBeNull();
  unmount();
  expect(remove).toHaveBeenCalledWith("online", expect.any(Function));
  expect(remove).toHaveBeenCalledWith("offline", expect.any(Function));
});
