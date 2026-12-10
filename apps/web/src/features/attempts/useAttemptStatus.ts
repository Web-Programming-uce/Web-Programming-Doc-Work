import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getSessionSignal } from "../../shared/api/http";
import { mockAuth } from "../auth/AuthProvider";
import { attemptKey, getAttempt, isAttemptId, isPendingAttempt } from "./api";
import { connectAttemptSocket } from "./attemptSocket";

export function useAttemptStatus(id: string) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: attemptKey(id),
    meta: { inlineError: true },
    queryFn: ({ signal }) => getAttempt(id, signal),
    enabled: isAttemptId(id),
    refetchInterval: ({ state }) => isPendingAttempt(state.data?.status) ? 2000 : false,
  });
  const pending = isPendingAttempt(query.data?.status);

  useEffect(() => {
    if (!pending || mockAuth) return;
    return connectAttemptSocket(id, () => {
      void client.invalidateQueries({ queryKey: attemptKey(id), exact: true });
    }, getSessionSignal());
  }, [client, id, pending]);

  const terminal = query.data?.status === "SCORED" || query.data?.status === "REVIEW_REQUIRED" ||
    query.data?.status === "FAILED";
  useEffect(() => {
    if (!terminal) return;
    void client.invalidateQueries({ queryKey: ["attempts"] });
    void client.invalidateQueries({ queryKey: ["dashboard"] });
  }, [client, id, terminal]);

  return query;
}
