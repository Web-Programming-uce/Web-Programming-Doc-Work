export type Rank = "iron" | "bronze" | "silver" | "gold" | "platinum" | "diamond";

/** Maps a backend-issued integer score. Missing or invalid scores stay unranked. */
export function rankForScore(score: number | null | undefined): Rank | null {
  if (typeof score !== "number" || !Number.isInteger(score) || score < 0 || score > 100) return null;
  if (score < 20) return "iron";
  if (score < 40) return "bronze";
  if (score < 60) return "silver";
  if (score < 75) return "gold";
  if (score < 90) return "platinum";
  return "diamond";
}
