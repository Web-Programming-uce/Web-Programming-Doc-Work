import { describe, expect, it } from "vitest";
import { safeDestination } from "./AuthClient";
import { loginSchema, preferencesSchema, registrationSchema } from "./schemas";

describe("session inputs", () => {
  it("requires a valid email and a password of at least eight characters", () => {
    expect(loginSchema.safeParse({ email: "invalid", password: "short" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "learner@example.test", password: "synthetic" }).success).toBe(true);
  });

  it("requires matching registration passwords", () => {
    const login = { email: "learner@example.test", password: "synthetic", displayName: "Demo" };
    expect(registrationSchema.safeParse({ ...login, confirmation: "different" }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...login, confirmation: "synthetic" }).success).toBe(true);
  });

  it.each([[0, false], [1, true], [30, true], [31, false]])("validates retention %i", (days, success) => {
    expect(preferencesSchema.safeParse({
      audioRetentionDays: days, preferredLanguage: "ES", weeklyReportOptIn: false,
    }).success).toBe(success);
  });

  it.each(["//example.test", "/\\example.test", "https://example.test", "/login"])("rejects redirect %s", (path) => {
    expect(safeDestination(path)).toBe("/");
  });

  it("preserves an internal path and filter", () => {
    expect(safeDestination("/historial?page=1")).toBe("/historial?page=1");
  });
});
