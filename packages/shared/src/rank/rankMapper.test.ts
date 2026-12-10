import { rankForScore } from "@skillcheck/shared/rank";
import { expect, it } from "vitest";

it.each([
  [0, "iron"], [19, "iron"], [20, "bronze"], [39, "bronze"],
  [40, "silver"], [59, "silver"], [60, "gold"], [74, "gold"],
  [75, "platinum"], [89, "platinum"], [90, "diamond"], [100, "diamond"],
] as const)("maps the official score %s to %s", (score, rank) => {
  expect(rankForScore(score)).toBe(rank);
});

it.each([NaN, Infinity, -Infinity, -1, 101, 19.5, 89.999, null, undefined])(
  "leaves invalid or missing scores unranked (%s)",
  (score) => expect(rankForScore(score)).toBeNull(),
);
