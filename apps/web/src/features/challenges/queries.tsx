
import { useQuery } from "@tanstack/react-query";
import { fetchChallenges, fetchChallenge } from "./api";

export function useChallengesQuery() {
  return useQuery({
    queryKey: ["challenges"],
    queryFn: ({ signal }) => fetchChallenges(signal),
  });
}

export function useChallengeQuery(id: string) {
  return useQuery({
    queryKey: ["challenge", id],
    queryFn: ({ signal }) => fetchChallenge(id, signal),
    enabled: id.trim().length > 0,
  });
}
