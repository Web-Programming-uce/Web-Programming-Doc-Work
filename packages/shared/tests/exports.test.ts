import * as shared from "@skillcheck/shared";
import * as rank from "@skillcheck/shared/rank";
import * as tips from "@skillcheck/shared/tips";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("exposes the same runtime API through the root and dedicated subpaths", () => {
  expect(shared.rankForScore).toBe(rank.rankForScore);
  expect(shared.tips).toBe(tips.tips);
  expect(shared.getApplicableTips).toBe(tips.getApplicableTips);
  expect(Object.keys(shared).sort()).toEqual(["getApplicableTips", "rankForScore", "tips"]);
});

it("is private and has no runtime dependencies", () => {
  const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  expect(manifest).toMatchObject({ name: "@skillcheck/shared", private: true, type: "module" });
  for (const field of ["dependencies", "optionalDependencies", "peerDependencies", "bundledDependencies"]) {
    expect(Object.keys(manifest[field] ?? {}), field).toEqual([]);
  }
});
