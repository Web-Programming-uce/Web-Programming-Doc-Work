import {
  type PropsWithChildren,
  useCallback,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { darkSchemeQuery, themeStorageKey } from "./themeInitScript";
import { ThemeContext, type ResolvedTheme, type Theme } from "./useTheme";

function readTheme(): Theme {
  try {
    const theme = globalThis.window?.localStorage.getItem(themeStorageKey);
    return theme === "light" || theme === "dark" ? theme : "system";
  } catch {
    return "system";
  }
}

function readSystemTheme(): ResolvedTheme {
  return globalThis.window?.matchMedia?.(darkSchemeQuery).matches ? "dark" : "light";
}

function readServerTheme(): ResolvedTheme {
  return "light";
}

function subscribeToSystemTheme(onChange: () => void): () => void {
  const media = window.matchMedia?.(darkSchemeQuery);
  media?.addEventListener("change", onChange);
  return () => media?.removeEventListener("change", onChange);
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const [theme, setPreference] = useState(readTheme);
  const systemTheme = useSyncExternalStore(
    subscribeToSystemTheme,
    readSystemTheme,
    readServerTheme,
  );
  const resolvedTheme = theme === "system" ? systemTheme : theme;

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
  }, [resolvedTheme]);

  const setTheme = useCallback((nextTheme: Theme) => {
    setPreference(nextTheme);
    try {
      window.localStorage.setItem(themeStorageKey, nextTheme);
    } catch {
      // The in-memory preference still applies when persistence is unavailable.
    }
  }, []);

  const value = useMemo(() => ({ theme, resolvedTheme, setTheme }), [theme, resolvedTheme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
