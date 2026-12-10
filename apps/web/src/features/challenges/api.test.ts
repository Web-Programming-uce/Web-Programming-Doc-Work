
import { describe, expect, it } from "vitest";
import { isChallenge } from "./api";

const challenge = {
  id: "intro",
  title: "Preséntate",
  description: "Presenta tus estudios.",
  language: "ES",
  durationSeconds: 60,
};

describe("Challenge validation", () => {
  it("accepts the existing Spanish challenge contract", () => {
    expect(isChallenge(challenge)).toBe(true);
  });

  it("accepts English challenges", () => {
    expect(
      isChallenge({
        ...challenge,
        language: "EN",
      }),
    ).toBe(true);
  });

  it("accepts the extended challenge contract", () => {
    expect(
      isChallenge({
        ...challenge,
        difficulty: "MEDIUM",
        objective: "INTERVIEW",
        active: true,
      }),
    ).toBe(true);
  });

  it("rejects unsupported languages", () => {
    expect(
      isChallenge({
        ...challenge,
        language: "FR",
      }),
    ).toBe(false);
  });

  it("rejects unsupported difficulty values", () => {
    expect(
      isChallenge({
        ...challenge,
        difficulty: "EXTREME",
      }),
    ).toBe(false);
  });

  it("rejects unsupported objective values", () => {
    expect(
      isChallenge({
        ...challenge,
        objective: "UNKNOWN",
      }),
    ).toBe(false);
  });

  it("rejects invalid active values", () => {
    expect(
      isChallenge({
        ...challenge,
        active: "true",
      }),
    ).toBe(false);
  });

  it.each([59, 91, 75.5])(
    "rejects invalid duration %s",
    (durationSeconds) => {
      expect(
        isChallenge({
          ...challenge,
          durationSeconds,
        }),
      ).toBe(false);
    },
  );
});
