import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createHashRouter, Navigate } from "react-router";
import { RouterProvider } from "react-router/dom";
import { ThemeProvider } from "@skillcheck/ui";
import { App, LoadingRoute, UnknownRoute } from "./App";
import "@skillcheck/ui/tokens.css";
import "@skillcheck/ui/fonts.css";
import "@skillcheck/ui/components.css";
import "./styles/lab.css";

const router = createHashRouter([{
  path: "/",
  Component: App,
  HydrateFallback: LoadingRoute,
  children: [
    { index: true, element: <Navigate to="/ui" replace /> },
    { path: "ui", lazy: () => import("./pages/Gallery") },
    { path: "chakra", lazy: () => import("./pages/ChakraDemo") },
    { path: "mui", lazy: () => import("./pages/MuiDemo") },
    { path: "*", Component: UnknownRoute },
  ],
}]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider><RouterProvider router={router} /></ThemeProvider>
  </StrictMode>,
);
