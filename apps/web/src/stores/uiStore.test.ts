
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { useUIStore } from "./uiStore";

describe("UI store", () => {
  beforeEach(() => {
    localStorage.clear();

    useUIStore.setState({
      language: "ES",
      toasts: [],
    });
  });

  it("updates the selected language", () => {
    useUIStore.getState().setLanguage("EN");

    expect(
      useUIStore.getState().language,
    ).toBe("EN");
  });

  it("persists the selected language", () => {
    useUIStore.getState().setLanguage("EN");

    expect(
      localStorage.getItem("skillcheck-language"),
    ).toBe("EN");
  });

  it("remains usable when storage is unavailable", () => {
    const storageSpy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("Storage unavailable");
      });

    try {
      useUIStore.getState().setLanguage("EN");

      expect(
        useUIStore.getState().language,
      ).toBe("EN");
    } finally {
      storageSpy.mockRestore();
    }
  });

  it("adds a toast notification", () => {
    useUIStore
      .getState()
      .addToast("Test notification", "success");

    const { toasts } = useUIStore.getState();

    expect(toasts).toHaveLength(1);

    expect(toasts[0]).toMatchObject({
      message: "Test notification",
      type: "success",
    });
  });

  it("removes a toast notification", () => {
    useUIStore.getState().addToast("Test notification");

    const toast = useUIStore.getState().toasts[0];

    useUIStore.getState().removeToast(toast.id);

    expect(
      useUIStore.getState().toasts,
    ).toHaveLength(0);
  });

  it("clears all toast notifications", () => {
    useUIStore.getState().addToast("First");
    useUIStore.getState().addToast("Second");

    useUIStore.getState().clearToasts();

    expect(
      useUIStore.getState().toasts,
    ).toHaveLength(0);
  });
});
