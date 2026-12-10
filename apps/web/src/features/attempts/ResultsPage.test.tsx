import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { ResultsPage } from "./ResultsPage";
import { useAttemptStatus } from "./useAttemptStatus";

vi.mock("./useAttemptStatus");
const query = vi.mocked(useAttemptStatus);
const attempt = {
  id: "a5555555-aaaa-4aaa-aaaa-aaaaaaaaaaaa",
  challengeId: "team-project",
  language: "ES",
  durationMs: 71000,
  createdAt: "2026-12-10T10:00:00Z",
  updatedAt: "2026-12-10T10:01:00Z",
  expiresAt: "2026-12-17T10:00:00Z",
} as const;

function renderAttempt(data: NonNullable<ReturnType<typeof useAttemptStatus>["data"]>) {
  query.mockReturnValue({
    data,
    isError: false,
    isPending: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useAttemptStatus>);
  render(<MemoryRouter initialEntries={[`/intentos/${attempt.id}`]}>
    <Routes><Route path="/intentos/:attemptId" element={<ResultsPage />} /></Routes>
  </MemoryRouter>);
}

it("presents the persisted breakdown and identifies the synthetic evaluation", () => {
  renderAttempt({
    ...attempt,
    status: "SCORED",
    score: {
      total: 83,
      rank: "GOLD",
      duration: { score: 98, seconds: 71 },
      fillers: { score: 75, per100Words: 2.5, wordCount: 40, confirmed: [{ word: "eh", count: 1 }] },
      clarity: { score: 78, mainIdea: 1, example: 0.5, closing: 1, evidence: [
        { criterion: "example", span: "Acortamos el proceso." },
      ] },
      tip: "Agrega un ejemplo específico.",
      transcript: "Esta es una transcripción sintética.",
      methodology: { stt: "fake", llm: "deterministic", promptVersion: "v1", rubricVersion: "v2" },
    },
  });

  const ring = screen.getByRole("progressbar", { name: "Puntaje total" });
  expect(ring.getAttribute("aria-valuenow")).toBe("83");
  // The backend-issued rank is authoritative even if it disagrees with local thresholds.
  expect(screen.getByText("Gold").getAttribute("data-rank")).toBe("gold");
  expect(screen.getByText("71 s")).toBeTruthy();
  expect(screen.getByText("eh").closest("li")?.textContent).toContain("1");
  expect(screen.getByText("Acortamos el proceso.")).toBeTruthy();
  expect(screen.getByText("Agrega un ejemplo específico.")).toBeTruthy();
  expect(screen.getByText("Esta es una transcripción sintética.")).toBeTruthy();
  expect(screen.getByText(/Evaluación de demostración/)).toBeTruthy();
  const method = screen.getByText("Cómo se evaluó").closest("details")!;
  expect(within(method).getByText("v2")).toBeTruthy();
});

it("shows an unscored review-required attempt without exposing a score or transcript", () => {
  renderAttempt({ ...attempt, status: "REVIEW_REQUIRED" });
  expect(screen.getByRole("alert").textContent).toContain("Tu grabación necesita revisión");
  expect(screen.queryByRole("progressbar")).toBeNull();
  expect(screen.queryByText("Transcripción")).toBeNull();
});
