import { useMutation } from "@tanstack/react-query";
import { apiFetch } from "../../shared/api/http";
import type { AttemptSummary } from "./api";

export function useCreateAttempt() {
  return useMutation({
    meta: { inlineError: true },
    mutationFn: ({ challengeId, key, signal }: { challengeId: string; key: string; signal: AbortSignal }) =>
      apiFetch<Pick<AttemptSummary, "id" | "challengeId" | "status" | "createdAt">>("/attempts", {
        method: "POST", auth: true, body: { challengeId }, idempotencyKey: key, signal,
      }),
  });
}
