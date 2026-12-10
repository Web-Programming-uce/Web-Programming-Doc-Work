export const themeStorageKey = "skillcheck-theme";
export const darkSchemeQuery = "(prefers-color-scheme: dark)";

// Runs as a classic inline script in <head>, before the application and its styles.
export const themeInitScript = `(() => {
  let preference;
  try {
    preference = window.localStorage.getItem(${JSON.stringify(themeStorageKey)});
  } catch {
    // Storage can be disabled by the browser or webview.
  }
  if (preference !== "light" && preference !== "dark") {
    preference = window.matchMedia?.(${JSON.stringify(darkSchemeQuery)}).matches ? "dark" : "light";
  }
  document.documentElement.dataset.theme = preference;
})();`;
