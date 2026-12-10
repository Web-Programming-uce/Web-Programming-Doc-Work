import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, getSessionSignal } from "../../shared/api/http";
import type { Challenge } from "../challenges/api";
import type { Page } from "../attempts/api";

const searchKey = ["challenge-search"] as const;

export function useAdminChallenges(filters: { q: string; language: string; difficulty: string; page: number }) {
  const params = new URLSearchParams({ size: "10", page: String(filters.page) });
  if (filters.q) params.set("q", filters.q);
  if (filters.language) params.set("language", filters.language);
  if (filters.difficulty) params.set("difficulty", filters.difficulty);
  return useQuery({
    queryKey: [...searchKey, filters],
    queryFn: ({ signal }) => apiFetch<Page<Challenge>>(`/challenges/search?${params}`, { auth: true, signal }),
    placeholderData: keepPreviousData,
    meta: { inlineError: true },
  });
}

export function useRefreshChallenges() {
  const queries = useQueryClient();
  return (id: string) => Promise.all([
    queries.invalidateQueries({ queryKey: searchKey }),
    queries.invalidateQueries({ queryKey: ["challenges"] }),
    queries.invalidateQueries({ queryKey: ["challenge", id] }),
  ]);
}

export function useDeleteChallenge() {
  const queries = useQueryClient();
  const refresh = useRefreshChallenges();
  return useMutation({
    mutationKey: ["delete-challenge"],
    scope: { id: "delete-challenge" },
    mutationFn: (id: string) => apiFetch<void>(`/challenges/${encodeURIComponent(id)}`, { auth: true, method: "DELETE" }),
    meta: { inlineError: true },
    async onMutate(id) {
      const session = getSessionSignal();
      await Promise.all([
        queries.cancelQueries({ queryKey: searchKey }),
        queries.cancelQueries({ queryKey: ["challenges"] }),
      ]);
      session?.throwIfAborted();
      const searches = queries.getQueriesData<Page<Challenge>>({ queryKey: searchKey });
      const catalog = queries.getQueryData<Challenge[]>(["challenges"]);
      queries.setQueriesData<Page<Challenge>>({ queryKey: searchKey }, (page) => page && ({
        ...page, content: page.content.filter((item) => item.id !== id),
      }));
      queries.setQueryData<Challenge[]>(["challenges"], (items) => items?.filter((item) => item.id !== id));
      return { searches, catalog, session };
    },
    onError(_error, _id, snapshot) {
      if (!snapshot || snapshot.session?.aborted) return;
      for (const [key, page] of snapshot.searches) {
        queries.setQueryData(key, page);
      }
      queries.setQueryData(["challenges"], snapshot.catalog);
    },
    onSettled(_data, _error, id, snapshot) {
      if (!snapshot?.session?.aborted) return refresh(id);
    },
  });
}
