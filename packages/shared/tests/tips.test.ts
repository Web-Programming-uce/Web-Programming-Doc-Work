import { getApplicableTips, tips } from "@skillcheck/shared/tips";
import { expect, it } from "vitest";

it("provides at least 20 unique, bilingual tips with stable identifiers and all five categories", () => {
  expect(tips.length).toBeGreaterThanOrEqual(20);
  expect(new Set(tips.map(({ id }) => id)).size).toBe(tips.length);
  expect(new Set(tips.map(({ category }) => category))).toEqual(new Set([
    "duration", "fillers", "clarity", "recovery", "preparation",
  ]));
  for (const locale of ["es", "en"] as const) {
    const texts = tips.map(({ text }) => text[locale].trim());
    expect(texts.every(Boolean)).toBe(true);
    expect(new Set(texts).size).toBe(texts.length);
  }
  for (const { id, condition } of tips) {
    expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)+$/);
    expect([
      "shortDuration", "longDuration", "frequentFillers", "missingClarity", "stage",
    ]).toContain(condition.kind);
  }
  expect(getApplicableTips({ stage: "recovery" }).some(({ text }) =>
    text.es.includes("Respira y retoma con una idea"))).toBe(true);
});

it("includes duration and filler tips only beyond their strict thresholds", () => {
  for (const durationSeconds of [60, 75, 90]) {
    expect(getApplicableTips({ durationSeconds, fillersPer100: 5 })).toEqual([]);
  }
  for (const [context, kind] of [
    [{ durationSeconds: 59.99 }, "shortDuration"],
    [{ durationSeconds: 90.01 }, "longDuration"],
    [{ fillersPer100: 5.01 }, "frequentFillers"],
  ] as const) {
    const applicable = getApplicableTips(context);
    expect(applicable.length).toBeGreaterThan(0);
    expect(applicable.every(({ condition }) => condition.kind === kind)).toBe(true);
  }
});

it("recommends only for clarity criteria explicitly assessed at zero", () => {
  expect(getApplicableTips({ clarity: { mainIdea: 0.5, example: 1 } })).toEqual([]);
  for (const criterion of ["mainIdea", "example", "closing"] as const) {
    const applicable = getApplicableTips({ clarity: { [criterion]: 0 } });
    expect(applicable.length).toBeGreaterThan(0);
    expect(applicable.every(({ condition }) =>
      condition.kind === "missingClarity" && condition.criterion === criterion)).toBe(true);
  }
});

it("never infers missing measurements from stage or invalid input", () => {
  expect(getApplicableTips({})).toEqual([]);
  expect(getApplicableTips({ durationSeconds: null, fillersPer100: null, clarity: { example: null } })).toEqual([]);
  expect(getApplicableTips({ durationSeconds: NaN, fillersPer100: Infinity })).toEqual([]);
  expect(getApplicableTips({ durationSeconds: -1, fillersPer100: -1 })).toEqual([]);
  const preparation = getApplicableTips({ stage: "preparation" });
  expect(preparation.length).toBeGreaterThan(0);
  expect(preparation.every(({ category }) => category === "preparation")).toBe(true);
});
