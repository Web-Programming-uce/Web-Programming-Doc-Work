
import { apiFetch } from "../../shared/api/http";

export interface Challenge {
  id: string;
  title: string;
  description: string;
  language: "ES" | "EN";
  durationSeconds: number;
  difficulty?: "EASY" | "MEDIUM" | "HARD";
  objective?: "PRESENTATION" | "INTERVIEW" | "GROUP";
  active?: boolean;
}

export function isChallenge(
  value: unknown,
): value is Challenge {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const challenge = value as Record<string, unknown>;

  return (
    typeof challenge.id === "string" &&
    typeof challenge.title === "string" &&
    typeof challenge.description === "string" &&

    (
      challenge.language === "ES" ||
      challenge.language === "EN"
    ) &&

    typeof challenge.durationSeconds === "number" &&
    Number.isInteger(challenge.durationSeconds) &&
    challenge.durationSeconds >= 60 &&
    challenge.durationSeconds <= 90 &&

    (
      challenge.difficulty === undefined ||
      challenge.difficulty === "EASY" ||
      challenge.difficulty === "MEDIUM" ||
      challenge.difficulty === "HARD"
    ) &&

    (
      challenge.objective === undefined ||
      challenge.objective === "PRESENTATION" ||
      challenge.objective === "INTERVIEW" ||
      challenge.objective === "GROUP"
    ) &&

    (
      challenge.active === undefined ||
      typeof challenge.active === "boolean"
    )
  );
}

export async function fetchChallenges(
  signal: AbortSignal,
): Promise<Challenge[]> {
  const payload = await apiFetch<unknown>("/challenges", {
    signal,
  });

  if (!Array.isArray(payload) || !payload.every(isChallenge)) {
    throw new Error("Challenge API returned an invalid catalog");
  }

  return payload;
}

export async function fetchChallenge(
  id: string,
  signal: AbortSignal,
): Promise<Challenge> {
  const payload = await apiFetch<unknown>(
    `/challenges/${encodeURIComponent(id)}`,
    { signal },
  );

  if (!isChallenge(payload)) {
    throw new Error("Challenge API returned an invalid challenge");
  }

  return payload;
}
