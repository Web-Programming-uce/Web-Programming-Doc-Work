import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw/http";
import type { ReactNode } from "react";
import { expect, it } from "vitest";
import { server } from "../../test/mocks/server";
import { setTokenGetter } from "../../shared/api/http";
import { useDeleteChallenge } from "./useAdminChallenges";

it("removes a challenge optimistically and restores it after server rejection", async () => {
  let release!: () => void;
  const failure = new Promise<void>((resolve) => { release = resolve; });
  setTokenGetter(() => "mock-admin");
  server.use(http.delete("*/api/v1/challenges/test", async () => {
    await failure;
    return HttpResponse.json({}, { status: 409 });
  }));
  const client = new QueryClient();
  const challenge = { id: "test", title: "Synthetic challenge" };
  const page = { content: [challenge], totalElements: 1, totalPages: 1, page: 0, size: 10 };
  client.setQueryData(["challenge-search", {}], page);
  client.setQueryData(["challenges"], [challenge]);
  const { result } = renderHook(() => useDeleteChallenge(), {
    wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });

  try {
    act(() => { result.current.mutate("test"); });
    await waitFor(() => expect(client.getQueryData(["challenges"])).toEqual([]));
    expect(client.getQueryData(["challenge-search", {}])).toMatchObject({ content: [] });
    release();
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(client.getQueryData(["challenges"])).toEqual([challenge]);
    expect(client.getQueryData(["challenge-search", {}])).toEqual(page);
  } finally {
    release();
    setTokenGetter(() => null);
  }
});
