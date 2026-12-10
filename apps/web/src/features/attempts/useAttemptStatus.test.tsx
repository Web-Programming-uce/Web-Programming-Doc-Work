import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw/http";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { setTokenGetter } from "../../shared/api/http";
import { server } from "../../test/mocks/server";
import { useAttemptStatus } from "./useAttemptStatus";

vi.mock("../auth/AuthProvider", () => ({ mockAuth: true }));

afterEach(() => setTokenGetter(() => null));

it("converges to the persisted terminal state through REST without WebSocket events", async () => {
  const id = "30000000-0000-4000-8000-000000000001";
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  let reads = 0;
  setTokenGetter(() => "synthetic-session");
  server.use(http.get(`*/api/v1/attempts/${id}`, () => HttpResponse.json({
    id, status: ++reads === 1 ? "PROCESSING" : "SCORED",
  })));
  const { result } = renderHook(() => useAttemptStatus(id), {
    wrapper: ({ children }: { children: ReactNode }) =>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });

  await waitFor(() => { expect(result.current.data?.status).toBe("PROCESSING"); });
  await waitFor(() => { expect(result.current.data?.status).toBe("SCORED"); }, { timeout: 4000 });
  expect(reads).toBe(2);
});
