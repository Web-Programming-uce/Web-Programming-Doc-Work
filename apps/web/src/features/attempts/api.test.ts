import { expect, it } from "vitest";
import { isAttemptId, isPendingAttempt } from "./api";
import { parseAttemptEvent } from "./attemptSocket";

const id = "a5555555-aaaa-4aaa-aaaa-aaaaaaaaaaaa";

it.each(["invalid", "null", '{"attemptId":"other","status":"SCORED","progress":100}',
  JSON.stringify({ attemptId: id, status: "COMPLETED", progress: 100 }),
  JSON.stringify({ attemptId: id, status: "SCORED", progress: 101 }),
])("ignores malformed or unrelated events", (message) => {
  expect(parseAttemptEvent(message, id)).toBeNull();
});

it("accepts a verified status payload for the requested attempt", () => {
  expect(isAttemptId(id)).toBe(true);
  expect(parseAttemptEvent(JSON.stringify({ attemptId: id, status: "SCORED", progress: 100 }), id))
    .toEqual({ attemptId: id, status: "SCORED", progress: 100 });
});

it("polls uploaded and processing attempts and stops at terminal states", () => {
  expect(isPendingAttempt("UPLOADED")).toBe(true);
  expect(isPendingAttempt("PROCESSING")).toBe(true);
  expect(isPendingAttempt("SCORED")).toBe(false);
  expect(isPendingAttempt("FAILED")).toBe(false);
  expect(isPendingAttempt("REVIEW_REQUIRED")).toBe(false);
});
