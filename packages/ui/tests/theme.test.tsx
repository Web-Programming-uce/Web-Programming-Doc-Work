import { act, cleanup, renderHook } from "@testing-library/react";
import { StrictMode, type PropsWithChildren } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, useTheme } from "@skillcheck/ui";
import { themeInitScript } from "@skillcheck/ui/theme-init-script";

const storageKey = "skillcheck-theme";
const systemQuery = "(prefers-color-scheme: dark)";

function mockSystemTheme(dark = false) {
  const media = Object.assign(new EventTarget(), { matches: dark, media: systemQuery });
  const addListener = vi.spyOn(media, "addEventListener");
  const removeListener = vi.spyOn(media, "removeEventListener");
  const matchMedia = vi.fn(() => media);
  vi.stubGlobal("matchMedia", matchMedia);

  return {
    addListener,
    removeListener,
    matchMedia,
    setDark(matches: boolean) {
      media.matches = matches;
      act(() => {
        media.dispatchEvent(Object.assign(new Event("change"), { matches }));
      });
    },
  };
}

function renderTheme(wrapper = ThemeProvider) {
  return renderHook(useTheme, { wrapper });
}

function expectDocumentTheme(theme: "light" | "dark") {
  expect(document.documentElement.dataset.theme).toBe(theme);
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
});

describe("ThemeProvider", () => {
  it("loads and persists an explicit choice across mounts", () => {
    mockSystemTheme(false);
    localStorage.setItem(storageKey, "dark");
    const first = renderTheme();

    expect(first.result.current.theme).toBe("dark");
    expectDocumentTheme("dark");
    act(() => first.result.current.setTheme("light"));
    expect(localStorage.getItem(storageKey)).toBe("light");
    expectDocumentTheme("light");

    first.unmount();
    expect(renderTheme().result.current.theme).toBe("light");
  });

  it("defaults to system and follows operating system changes", () => {
    const system = mockSystemTheme(true);
    const { result } = renderTheme();

    expect(system.matchMedia).toHaveBeenCalledWith(systemQuery);
    expect(result.current).toMatchObject({ theme: "system", resolvedTheme: "dark" });
    expectDocumentTheme("dark");
    system.setDark(false);
    expect(result.current.resolvedTheme).toBe("light");
    expectDocumentTheme("light");
    expect(localStorage.getItem(storageKey)).toBeNull();
  });

  it("respects an explicit theme and resumes tracking when system is selected", () => {
    const system = mockSystemTheme(false);
    const { result } = renderTheme();
    act(() => result.current.setTheme("light"));

    system.setDark(true);
    expect(result.current.resolvedTheme).toBe("light");
    expectDocumentTheme("light");

    act(() => result.current.setTheme("system"));
    expect(localStorage.getItem(storageKey)).toBe("system");
    expect(result.current).toMatchObject({ theme: "system", resolvedTheme: "dark" });
    expectDocumentTheme("dark");
  });

  it("restores a saved system preference", () => {
    mockSystemTheme(true);
    localStorage.setItem(storageKey, "system");
    expect(renderTheme().result.current).toMatchObject({ theme: "system", resolvedTheme: "dark" });
  });

  it("falls back to the system when storage cannot be accessed", () => {
    mockSystemTheme(true);
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("Storage unavailable", "SecurityError");
    });

    expect(renderTheme().result.current.theme).toBe("system");
    expectDocumentTheme("dark");
  });

  it("keeps changes in memory when storage writes fail", () => {
    mockSystemTheme(false);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage full", "QuotaExceededError");
    });
    const { result } = renderTheme();

    act(() => result.current.setTheme("dark"));
    expect(result.current.theme).toBe("dark");
    expectDocumentTheme("dark");
    expect(localStorage.getItem(storageKey)).toBeNull();
  });

  it("uses light when matchMedia is unavailable", () => {
    vi.stubGlobal("matchMedia", undefined);
    expect(renderTheme().result.current.resolvedTheme).toBe("light");
    expectDocumentTheme("light");
  });

  it("cleans up each change listener in Strict Mode", () => {
    const system = mockSystemTheme();
    function Wrapper({ children }: PropsWithChildren) {
      return <StrictMode><ThemeProvider>{children}</ThemeProvider></StrictMode>;
    }

    const { unmount } = renderTheme(Wrapper);
    unmount();

    expect(system.addListener).toHaveBeenCalledWith("change", expect.any(Function));
    expect(system.removeListener.mock.calls).toEqual(system.addListener.mock.calls);
    system.setDark(true);
    expectDocumentTheme("light");
  });
});

describe("themeInitScript", () => {
  it.each([
    ["light", true, "light"],
    ["dark", false, "dark"],
    ["system", true, "dark"],
    ["system", false, "light"],
    ["invalid", true, "dark"],
    [null, false, "light"],
  ] as const)("agrees with the provider for stored %s, system dark=%s", (stored, dark, expected) => {
    mockSystemTheme(dark);
    if (stored !== null) localStorage.setItem(storageKey, stored);

    new Function(themeInitScript)();
    expectDocumentTheme(expected);
    expect(renderTheme().result.current.resolvedTheme).toBe(expected);
    expectDocumentTheme(expected);
  });

  it("uses the system preference when localStorage reads fail", () => {
    mockSystemTheme(true);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Storage unavailable", "SecurityError");
    });

    new Function(themeInitScript)();
    expectDocumentTheme("dark");
  });

  it("uses light before React when matchMedia is unavailable", () => {
    vi.stubGlobal("matchMedia", undefined);
    new Function(themeInitScript)();
    expectDocumentTheme("light");
  });
});
