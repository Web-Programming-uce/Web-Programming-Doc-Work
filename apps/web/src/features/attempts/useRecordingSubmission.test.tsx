import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { HttpResponse, http } from "msw/http";
import { afterEach, expect, it, vi } from "vitest";
import { server } from "../../test/mocks/server";
import { ApiClientError, setTokenGetter, TimeoutError } from "../../shared/api/http";
import { uploadWithProgress } from "../../shared/api/uploadWithProgress";
import { useRecordingSubmission } from "./useRecordingSubmission";

vi.mock("../../shared/api/uploadWithProgress", () => ({ uploadWithProgress: vi.fn() }));
const id = "a5555555-aaaa-4aaa-aaaa-aaaaaaaaaaaa";

function renderSubmission() {
  const client = new QueryClient();
  const blob = new Blob(["synthetic"], { type: "audio/webm" });
  return {
    ...renderHook(() => useRecordingSubmission("test"), {
      wrapper: ({ children }: { children: ReactNode }) =>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>,
    }),
    recording: { blob, durationMs: 1500, fileName: "sample.webm", mimeType: blob.type, sizeBytes: blob.size },
  };
}

afterEach(() => {
  setTokenGetter(() => null);
  vi.resetAllMocks();
});

it("reuses creation identity and the owned attempt after transient failures", async () => {
  const keys: (string | null)[] = [];
  setTokenGetter(() => "synthetic-session");
  server.use(
    http.post("*/api/v1/attempts", ({ request }) => {
      keys.push(request.headers.get("Idempotency-Key"));
      return keys.length === 1 ? HttpResponse.error() : HttpResponse.json({ id }, { status: 201 });
    }),
    http.get("*/api/v1/attempts/:id", () => HttpResponse.json({ id, status: "CREATED" })),
  );
  const upload = vi.mocked(uploadWithProgress);
  upload.mockRejectedValueOnce(new Error("Upload rejected")).mockResolvedValueOnce({ id, status: "UPLOADED" });
  const { result, recording } = renderSubmission();

  await act(async () => { await expect(result.current.submit(recording)).rejects.toThrow(); });
  await act(async () => { await expect(result.current.submit(recording)).rejects.toThrow("Upload rejected"); });
  await act(async () => { await expect(result.current.submit(recording)).resolves.toBe(id); });

  expect(keys).toHaveLength(2);
  expect(keys[0]).toMatch(/^[a-f0-9-]{36}$/i);
  expect(keys[1]).toBe(keys[0]);
  expect(upload.mock.calls.map(([path]) => path)).toEqual([`/attempts/${id}/audio`, `/attempts/${id}/audio`]);
  expect(upload.mock.calls[1][1].get("durationMs")).toBe("1500");
  expect((upload.mock.calls[1][1].get("file") as File).name).toBe("sample.webm");
});

it.each([new TimeoutError(), new ApiClientError(503, "Gateway response lost")])(
  "recovers from %s without uploading again when the server accepted audio",
  async (error) => {
    let reads = 0;
    setTokenGetter(() => "synthetic-session");
    server.use(
      http.post("*/api/v1/attempts", () => HttpResponse.json({ id }, { status: 201 })),
      http.get("*/api/v1/attempts/:id", () => HttpResponse.json({ id, status: ++reads === 1 ? "CREATED" : "PROCESSING" })),
    );
    const upload = vi.mocked(uploadWithProgress);
    upload.mockRejectedValueOnce(error);
    const { result, recording } = renderSubmission();

    await act(async () => { await expect(result.current.submit(recording)).resolves.toBe(id); });
    expect(reads).toBe(2);
    expect(upload).toHaveBeenCalledTimes(1);
  },
);

it("cancels the active transport without starting a retry", async () => {
  setTokenGetter(() => "synthetic-session");
  server.use(
    http.post("*/api/v1/attempts", () => HttpResponse.json({ id }, { status: 201 })),
    http.get("*/api/v1/attempts/:id", () => HttpResponse.json({ id, status: "CREATED" })),
  );
  const upload = vi.mocked(uploadWithProgress);
  upload.mockImplementation((_path, _body, signal) => new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  }));
  const { result, recording } = renderSubmission();
  const cancelled = result.current.submit(recording).catch((error: unknown) => error);
  await waitFor(() => { expect(upload).toHaveBeenCalledTimes(1); });
  await act(async () => {
    result.current.cancel();
    expect(await cancelled).toMatchObject({ name: "AbortError" });
  });
  expect(upload).toHaveBeenCalledTimes(1);
  expect(result.current.progress).toBeNull();
});
