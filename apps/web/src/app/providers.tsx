
import type { ReactNode } from "react";
import { ThemeProvider } from "@skillcheck/ui";
import { ToastRegion } from "../shared/errors/ToastRegion";
import { AuthProvider } from "../features/auth/AuthProvider";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./queryClient";
import { ErrorBoundary } from "../shared/components/ErrorBoundary";

interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({
  children,
}: AppProvidersProps) {
  return (
    <ThemeProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>{children}</AuthProvider>
          <ToastRegion />
        </QueryClientProvider>
      </ErrorBoundary>
    </ThemeProvider>
  );
}
