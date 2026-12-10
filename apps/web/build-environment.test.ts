import { describe, expect, it } from "vitest";
import { validateBuildEnvironment } from "./build-environment";

const qa = {
  VITE_DEPLOYMENT_ENV: "qa",
  VITE_AUTH_MODE: "oidc",
  VITE_OIDC_AUTHORITY: "https://identity.example.test/realms/skillcheck",
  VITE_OIDC_CLIENT_ID: "skillcheck-test",
};

describe("web build environment", () => {
  it("allows isolated local builds and mock serve", () => {
    expect(() => validateBuildEnvironment({}, "build")).not.toThrow();
    expect(() => validateBuildEnvironment({ VITE_AUTH_MODE: "mock" }, "serve")).not.toThrow();
    expect(() => validateBuildEnvironment({ VITE_AUTH_MODE: "mock" }, "build")).toThrow(/development web server/);
    const emulator = { VITE_CLIENT_PLATFORM: "android", VITE_API_BASE_URL: "http://10.0.2.2:8081" };
    expect(() => validateBuildEnvironment(emulator, "build")).not.toThrow();
    expect(() => validateBuildEnvironment({ ...qa, ...emulator }, "build")).toThrow(/HTTPS/);
  });

  it.each(["qa", "production"])("requires OIDC for %s and accepts valid public configuration", (target) => {
    expect(() => validateBuildEnvironment({ VITE_DEPLOYMENT_ENV: target }, "build")).toThrow(/require/);
    expect(() => validateBuildEnvironment({ ...qa, VITE_DEPLOYMENT_ENV: target }, "build")).not.toThrow();
  });

  it("requires absolute TLS origins and a client ID for protected native builds", () => {
    const native = { ...qa, VITE_CLIENT_PLATFORM: "android" };
    expect(() => validateBuildEnvironment(native, "build")).toThrow(/VITE_API_BASE_URL/);
    const complete = { ...native, VITE_API_BASE_URL: "https://gateway.example.test" };
    expect(() => validateBuildEnvironment(complete, "build")).not.toThrow();
    expect(() => validateBuildEnvironment({ ...complete, VITE_OIDC_CLIENT_ID: " " }, "build")).toThrow(/client ID/);
    expect(() => validateBuildEnvironment({ ...complete, VITE_OIDC_AUTHORITY: "http://localhost/realms/test" }, "build")).toThrow(/HTTPS/);
  });
});
