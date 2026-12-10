
import { cleanup } from "@testing-library/react";

import {
  beforeAll,
  beforeEach,
  afterEach,
  afterAll,
  vi,
} from "vitest";

import { server } from "./mocks/server";
import { useUIStore } from "../stores/uiStore";

beforeAll(() => {
  server.listen({
    onUnhandledFrame: "error",
  });
});

beforeEach(() => {
  localStorage.clear();

  useUIStore.setState({
    language: "ES",
    toasts: [],
  });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

afterAll(() => {
  server.close();
});
