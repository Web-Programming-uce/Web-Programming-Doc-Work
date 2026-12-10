
import {
  describe,
  expect,
  it,
} from "vitest";

import type {
  AudioRecording,
} from "../media/audioRecorder";

import {
  MAX_AUDIO_SIZE_BYTES,
  validateRecording,
} from "./recordingValidation";

function createRecording(
  durationMs = 75_000,
  size = 1024,
  mimeType = "audio/webm",
): AudioRecording {
  const blob = new Blob(
    [new Uint8Array(size)],
    { type: mimeType },
  );

  return {
    blob,
    durationMs,
    mimeType: blob.type,
    sizeBytes: blob.size,
    fileName: "recording.webm",
  };
}

describe("Recording duration validation", () => {
  it.each([
    60_000,
    75_000,
    90_000,
    120_000,
    180_000,
  ])("accepts a duration of %i milliseconds", (duration) => {
    expect(
      validateRecording(
        createRecording(duration),
      ),
    ).toEqual({
      valid: true,
      requiresConfirmation: false,
      errors: [],
    });
  });

  it.each([
    1000,
    30_000,
    55_000,
    59_999,
  ])("requires confirmation for %i milliseconds", (duration) => {
    expect(
      validateRecording(
        createRecording(duration),
      ),
    ).toEqual({
      valid: true,
      requiresConfirmation: true,
      errors: [],
    });
  });

  it.each([
    0,
    999,
    -1000,
  ])("rejects insufficient duration of %i milliseconds", (duration) => {
    expect(
      validateRecording(
        createRecording(duration),
      ),
    ).toEqual({
      valid: false,
      requiresConfirmation: false,
      errors: ["DURATION_TOO_SHORT"],
    });
  });

  it.each([
    180_001,
    200_000,
  ])("rejects excessive duration of %i milliseconds", (duration) => {
    expect(
      validateRecording(
        createRecording(duration),
      ),
    ).toMatchObject({
      valid: false,
      errors: ["DURATION_TOO_LONG"],
    });
  });

  it.each([
    NaN,
    Infinity,
    -Infinity,
    75_000.5,
  ])("rejects invalid duration %s", (duration) => {
    expect(
      validateRecording(
        createRecording(duration),
      ),
    ).toMatchObject({
      valid: false,
      errors: ["INVALID_DURATION"],
    });
  });
});

describe("Recording size validation", () => {
  it("rejects an empty audio file", () => {
    expect(
      validateRecording(
        createRecording(75_000, 0),
      ),
    ).toMatchObject({
      valid: false,
      errors: ["EMPTY_AUDIO"],
    });
  });

  it("accepts an audio file at the maximum size", () => {
    expect(
      validateRecording(
        createRecording(
          75_000,
          MAX_AUDIO_SIZE_BYTES,
        ),
      ).valid,
    ).toBe(true);
  });

  it("rejects an audio file exceeding the maximum by one byte", () => {
    expect(
      validateRecording(
        createRecording(
          75_000,
          MAX_AUDIO_SIZE_BYTES + 1,
        ),
      ),
    ).toMatchObject({
      valid: false,
      errors: ["FILE_TOO_LARGE"],
    });
  });

  it("uses the actual blob size instead of size metadata", () => {
    const recording = createRecording(
      75_000,
      MAX_AUDIO_SIZE_BYTES + 1,
    );

    recording.sizeBytes = 1024;

    expect(
      validateRecording(recording),
    ).toMatchObject({
      valid: false,
      errors: ["FILE_TOO_LARGE"],
    });
  });
});

describe("Recording MIME validation", () => {
  it.each([
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/ogg",
    "audio/mp4",
    "audio/m4a",
    "audio/wav",
  ])("accepts %s", (mimeType) => {
    expect(
      validateRecording(
        createRecording(
          75_000,
          1024,
          mimeType,
        ),
      ).valid,
    ).toBe(true);
  });

  it.each([
    "",
    "text/plain",
    "video/mp4",
    "application/json",
  ])("rejects %s", (mimeType) => {
    expect(
      validateRecording(
        createRecording(
          75_000,
          1024,
          mimeType,
        ),
      ),
    ).toMatchObject({
      valid: false,
      errors: ["UNSUPPORTED_FORMAT"],
    });
  });

  it("uses the actual blob MIME type instead of metadata", () => {
    const recording = createRecording(
      75_000,
      1024,
      "text/plain",
    );

    recording.mimeType = "audio/webm";

    expect(
      validateRecording(recording),
    ).toMatchObject({
      valid: false,
      errors: ["UNSUPPORTED_FORMAT"],
    });
  });
});

describe("Combined recording validation", () => {
  it("reports multiple validation failures", () => {
    const recording = createRecording(
      999,
      0,
      "text/plain",
    );

    expect(
      validateRecording(recording),
    ).toEqual({
      valid: false,
      requiresConfirmation: false,
      errors: [
        "EMPTY_AUDIO",
        "DURATION_TOO_SHORT",
        "UNSUPPORTED_FORMAT",
      ],
    });
  });

  it("does not allow confirmation to bypass size restrictions", () => {
    const recording = createRecording(
      55_000,
      MAX_AUDIO_SIZE_BYTES + 1,
    );

    expect(
      validateRecording(recording),
    ).toEqual({
      valid: false,
      requiresConfirmation: false,
      errors: ["FILE_TOO_LARGE"],
    });
  });
});
