
import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  getAudioExtension,
  isSupportedAudioMimeType,
  selectSupportedMimeType,
} from "./audioFormat";

function mockSupportedFormats(formats: string[]): void {
  vi.stubGlobal("MediaRecorder", {
    isTypeSupported: vi.fn((mimeType: string) =>
      formats.includes(mimeType),
    ),
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Audio MIME type selection", () => {
  it("prefers WebM with Opus", () => {
    mockSupportedFormats([
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4",
    ]);

    expect(selectSupportedMimeType()).toBe(
      "audio/webm;codecs=opus",
    );
  });

  it("falls back to standard WebM", () => {
    mockSupportedFormats(["audio/webm"]);

    expect(selectSupportedMimeType()).toBe("audio/webm");
  });

  it("falls back to Ogg with Opus", () => {
    mockSupportedFormats(["audio/ogg;codecs=opus"]);

    expect(selectSupportedMimeType()).toBe(
      "audio/ogg;codecs=opus",
    );
  });

  it("falls back to standard Ogg", () => {
    mockSupportedFormats(["audio/ogg"]);

    expect(selectSupportedMimeType()).toBe("audio/ogg");
  });

  it("falls back to MP4", () => {
    mockSupportedFormats(["audio/mp4"]);

    expect(selectSupportedMimeType()).toBe("audio/mp4");
  });

  it("returns undefined when no candidate is supported", () => {
    mockSupportedFormats([]);

    expect(selectSupportedMimeType()).toBeUndefined();
  });

  it("handles unavailable MediaRecorder", () => {
    vi.stubGlobal("MediaRecorder", undefined);

    expect(selectSupportedMimeType()).toBeUndefined();
  });
});

describe("Audio file extensions", () => {
  it.each([
    ["audio/webm;codecs=opus", "webm"],
    ["audio/webm", "webm"],
    ["audio/ogg;codecs=opus", "ogg"],
    ["audio/ogg", "ogg"],
    ["audio/mp4", "m4a"],
    ["audio/m4a", "m4a"],
    ["audio/wav", "wav"],
    ["AUDIO/WEBM", "webm"],
  ])("maps %s to %s", (mimeType, extension) => {
    expect(getAudioExtension(mimeType)).toBe(extension);
  });

  it("rejects an unsupported MIME type", () => {
    expect(() => getAudioExtension("video/mp4")).toThrow(
      "Unsupported audio MIME type.",
    );
  });
});

describe("Audio MIME validation", () => {
  it.each([
    "audio/webm",
    "audio/ogg",
    "audio/mp4",
    "audio/wav",
  ])("accepts %s", (mimeType) => {
    expect(isSupportedAudioMimeType(mimeType)).toBe(true);
  });

  it.each([
    "",
    "application/json",
    "video/mp4",
    "text/plain",
  ])("rejects %s", (mimeType) => {
    expect(isSupportedAudioMimeType(mimeType)).toBe(false);
  });
});
