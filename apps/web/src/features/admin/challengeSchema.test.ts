import { describe, expect, it } from "vitest";
import { createChallengeSchema, fieldsSchema } from "./challengeSchema";

const challenge = {
  id: "valid-slug", title: "Speak clearly", durationSeconds: 60, description: "",
  language: "ES", difficulty: "EASY", objective: "PRESENTATION",
};

describe("challenge validation", () => {
  it("enforces the backend create rules", () => {
    expect(createChallengeSchema.safeParse(challenge).success).toBe(true);
    expect(createChallengeSchema.safeParse({ ...challenge, id: "A" }).success).toBe(false);
    expect(createChallengeSchema.safeParse({ ...challenge, title: "t".repeat(201) }).success).toBe(false);
    expect(createChallengeSchema.safeParse({ ...challenge, description: "d".repeat(2001) }).success).toBe(false);
    expect(createChallengeSchema.safeParse({ ...challenge, durationSeconds: 59 }).success).toBe(false);
    expect(createChallengeSchema.safeParse({ ...challenge, durationSeconds: 91 }).success).toBe(false);
    expect(createChallengeSchema.safeParse({ ...challenge, language: "XX" }).success).toBe(false);
  });

  it("omits the identifier and unsupported active field on update", () => {
    const update = fieldsSchema.parse({ ...challenge, id: "old_legacy_id", active: false });
    expect(update).not.toHaveProperty("id");
    expect(update).not.toHaveProperty("active");
  });
});
