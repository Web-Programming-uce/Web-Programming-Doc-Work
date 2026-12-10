import { ThemeProvider } from "@skillcheck/ui";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, it } from "vitest";
import { Layout } from "./Layout";

function renderLayout() {
  return render(<ThemeProvider>
    <MemoryRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<h1>Inicio</h1>} />
          <Route path="/login" element={<h1>Ingreso</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>
  </ThemeProvider>);
}

it("stores the theme preference and restores it after mounting again", () => {
  const mounted = renderLayout();
  const theme = screen.getByRole<HTMLSelectElement>("combobox", { name: "Tema" });
  expect(theme.value).toBe("system");
  fireEvent.change(theme, { target: { value: "dark" } });
  expect(localStorage.getItem("skillcheck-theme")).toBe("dark");
  expect(document.documentElement.dataset.theme).toBe("dark");
  mounted.unmount();
  renderLayout();
  expect(screen.getByRole<HTMLSelectElement>("combobox", { name: "Tema" }).value).toBe("dark");
});

it("moves focus to main via skip link and after navigation", async () => {
  renderLayout();
  const main = screen.getByRole("main");
  fireEvent.click(screen.getByRole("link", { name: "Saltar al contenido" }));
  expect(document.activeElement).toBe(main);

  const login = screen.getByRole("link", { name: "Iniciar sesión" });
  login.focus();
  fireEvent.click(login);
  await waitFor(() => { expect(screen.getByRole("heading", { name: "Ingreso" })).toBeTruthy(); });
  expect(document.activeElement).toBe(main);
});
