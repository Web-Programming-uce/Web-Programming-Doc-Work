import { describe, expect, it } from "vitest";
import { challengeReducer, initialChallenge, isChallengeReady } from "./challenge";

describe("reference challenge", () => {
  it("requires a nonblank name and consent", () => {
    const blank = { ...initialChallenge, name: "   ", consent: true };
    const noConsent = { ...initialChallenge, name: "Ada" };
    expect(isChallengeReady(blank)).toBe(false);
    expect(isChallengeReady(noConsent)).toBe(false);
    expect(isChallengeReady({ ...noConsent, consent: true })).toBe(true);
    expect(challengeReducer(blank, { type: "request" }).open).toBe(false);
  });

  it("shows validation only after blur and updates it as the field changes", () => {
    const touched = challengeReducer(initialChallenge, { type: "blur" });
    expect(touched.touched).toBe(true);
    const named = challengeReducer(touched, { type: "name", value: "Ada" });
    expect(named.name).toBe("Ada");
    expect(named.touched).toBe(true);
  });

  it("only confirms an open, valid challenge and supports cancelling and repeating", () => {
    const ready = { ...initialChallenge, name: "Ada", consent: true };
    expect(challengeReducer(ready, { type: "confirm" }).success).toBe(false);
    const open = challengeReducer(ready, { type: "request" });
    expect(open.open).toBe(true);
    expect(challengeReducer(open, { type: "cancel" })).toEqual(ready);
    const success = challengeReducer(open, { type: "confirm" });
    expect(success).toMatchObject({ open: false, success: true });
    expect(challengeReducer(success, { type: "dismiss" }).success).toBe(false);
    expect(challengeReducer(success, { type: "request" })).toMatchObject({ open: true, success: false });
  });
});
