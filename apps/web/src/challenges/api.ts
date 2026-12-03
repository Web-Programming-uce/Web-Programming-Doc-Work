export interface Challenge {
  id: string;
  title: string;
  description: string;
  language: "ES";
  durationSeconds: number;
}

function isChallenge(value: unknown): value is Challenge {
  if (typeof value !== "object" || value === null) return false;
  const challenge = value as Record<string, unknown>;

  return typeof challenge.id === "string" &&
    typeof challenge.title === "string" &&
    typeof challenge.description === "string" &&
    challenge.language === "ES" &&
    typeof challenge.durationSeconds === "number" &&
    Number.isInteger(challenge.durationSeconds) &&
    challenge.durationSeconds >= 60 &&
    challenge.durationSeconds <= 90;
}

export async function fetchChallenges(signal: AbortSignal): Promise<Challenge[]> {
  const origin = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "") ?? "";
  const response = await fetch(`${origin}/api/v1/challenges`, {
    headers: { Accept: "application/json" },
    credentials: "omit",
    signal,
  });
  if (!response.ok) throw new Error(`Challenge API returned HTTP ${response.status}`);

  const payload: unknown = await response.json();
  if (!Array.isArray(payload) || !payload.every(isChallenge)) {
    throw new Error("Challenge API returned an invalid catalog");
  }
  return payload;
}
