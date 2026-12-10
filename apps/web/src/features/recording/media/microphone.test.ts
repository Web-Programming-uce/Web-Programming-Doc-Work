
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  assertMicrophoneSupport,
  MicrophoneError,
  normalizeMicrophoneError,
  releaseMicrophone,
  requestMicrophone,
} from "./microphone";

const getUserMedia = vi.fn();

const originalMediaDevices = Object.getOwnPropertyDescriptor(
  navigator,
  "mediaDevices",
);

const originalSecureContext = Object.getOwnPropertyDescriptor(
  window,
  "isSecureContext",
);

function setMediaDevices(value: unknown): void {
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value,
  });
}

function setSecureContext(value: boolean): void {
  Object.defineProperty(window, "isSecureContext", {
    configurable: true,
    value,
  });
}

function createMockStream() {
  const firstTrack = { stop: vi.fn() };
  const secondTrack = { stop: vi.fn() };

  const stream = {
    getTracks: vi.fn(() => [firstTrack, secondTrack]),
  } as unknown as MediaStream;

  return {
    stream,
    firstTrack,
    secondTrack,
  };
}

beforeEach(() => {
  getUserMedia.mockReset();

  setSecureContext(true);

  setMediaDevices({
    getUserMedia,
  });

  vi.stubGlobal("MediaRecorder", class MockMediaRecorder {});
});

afterEach(() => {
  if (originalMediaDevices) {
    Object.defineProperty(
      navigator,
      "mediaDevices",
      originalMediaDevices,
    );
  } else {
    Reflect.deleteProperty(navigator, "mediaDevices");
  }

  if (originalSecureContext) {
    Object.defineProperty(
      window,
      "isSecureContext",
      originalSecureContext,
    );
  } else {
    Reflect.deleteProperty(window, "isSecureContext");
  }

  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Microphone support", () => {
  it("accepts a secure and supported environment", () => {
    expect(() => assertMicrophoneSupport()).not.toThrow();
  });

  it("rejects insecure contexts", () => {
    setSecureContext(false);

    expect(() => assertMicrophoneSupport()).toThrow(
      expect.objectContaining({
        code: "INSECURE_CONTEXT",
      }),
    );
  });

  it("rejects unavailable media devices", () => {
    setMediaDevices(undefined);

    expect(() => assertMicrophoneSupport()).toThrow(
      expect.objectContaining({
        code: "UNSUPPORTED",
      }),
    );
  });

  it("rejects unavailable MediaRecorder", () => {
    vi.stubGlobal("MediaRecorder", undefined);

    expect(() => assertMicrophoneSupport()).toThrow(
      expect.objectContaining({
        code: "UNSUPPORTED",
      }),
    );
  });
});

describe("Microphone permission", () => {
  it("requests audio without video and returns the stream", async () => {
    const { stream } = createMockStream();

    getUserMedia.mockResolvedValue(stream);

    await expect(requestMicrophone()).resolves.toBe(stream);

    expect(getUserMedia).toHaveBeenCalledWith({
      audio: true,
      video: false,
    });
  });

  it("handles denied microphone permission", async () => {
    getUserMedia.mockRejectedValue(
      new DOMException("Denied", "NotAllowedError"),
    );

    await expect(requestMicrophone()).rejects.toMatchObject({
      code: "PERMISSION_DENIED",
    });
  });

  it("handles a missing microphone", async () => {
    getUserMedia.mockRejectedValue(
      new DOMException("Missing", "NotFoundError"),
    );

    await expect(requestMicrophone()).rejects.toMatchObject({
      code: "DEVICE_NOT_FOUND",
    });
  });

  it("handles an unavailable microphone", async () => {
    getUserMedia.mockRejectedValue(
      new DOMException("Unavailable", "NotReadableError"),
    );

    await expect(requestMicrophone()).rejects.toMatchObject({
      code: "DEVICE_UNAVAILABLE",
    });
  });

  it("handles interrupted permission requests", async () => {
    getUserMedia.mockRejectedValue(
      new DOMException("Interrupted", "AbortError"),
    );

    await expect(requestMicrophone()).rejects.toMatchObject({
      code: "REQUEST_ABORTED",
    });
  });

  it("allows retry after permission denial", async () => {
    const { stream } = createMockStream();

    getUserMedia
      .mockRejectedValueOnce(
        new DOMException("Denied", "NotAllowedError"),
      )
      .mockResolvedValueOnce(stream);

    await expect(requestMicrophone()).rejects.toMatchObject({
      code: "PERMISSION_DENIED",
    });

    await expect(requestMicrophone()).resolves.toBe(stream);

    expect(getUserMedia).toHaveBeenCalledTimes(2);
  });

  it("does not request the microphone in an insecure context", async () => {
    setSecureContext(false);

    await expect(requestMicrophone()).rejects.toMatchObject({
      code: "INSECURE_CONTEXT",
    });

    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it("does not request the microphone without MediaRecorder", async () => {
    vi.stubGlobal("MediaRecorder", undefined);

    await expect(requestMicrophone()).rejects.toMatchObject({
      code: "UNSUPPORTED",
    });

    expect(getUserMedia).not.toHaveBeenCalled();
  });
});

describe("Microphone error normalization", () => {
  it("preserves existing typed microphone errors", () => {
    const error = new MicrophoneError(
      "PERMISSION_DENIED",
      "Permission denied.",
    );

    expect(normalizeMicrophoneError(error)).toBe(error);
  });

  it("normalizes unexpected errors", () => {
    expect(
      normalizeMicrophoneError(new Error("Unexpected")),
    ).toMatchObject({
      code: "UNKNOWN",
    });
  });
});

describe("Microphone resource cleanup", () => {
  it("stops every track in the media stream", () => {
    const { stream, firstTrack, secondTrack } =
      createMockStream();

    releaseMicrophone(stream);

    expect(firstTrack.stop).toHaveBeenCalledTimes(1);
    expect(secondTrack.stop).toHaveBeenCalledTimes(1);
  });

  it("safely handles an empty stream reference", () => {
    expect(() => releaseMicrophone(null)).not.toThrow();
    expect(() => releaseMicrophone(undefined)).not.toThrow();
  });
});


describe("Native WebView microphone compatibility (WP-107)", () => {
  const originalPermissions = Object.getOwnPropertyDescriptor(
    navigator,
    "permissions",
  );

  function mockPermissions(query: ReturnType<typeof vi.fn>): void {
    Object.defineProperty(navigator, "permissions", {
      configurable: true,
      value: { query },
    });
  }

  afterEach(() => {
    if (originalPermissions) {
      Object.defineProperty(
        navigator,
        "permissions",
        originalPermissions,
      );
    } else {
      Reflect.deleteProperty(navigator, "permissions");
    }
  });

  it("allows Android microphone access when permission reports prompt", async () => {
    const { stream } = createMockStream();

    const query = vi.fn().mockResolvedValue({
      state: "prompt",
    });

    mockPermissions(query);
    getUserMedia.mockResolvedValue(stream);

    await expect(requestMicrophone()).resolves.toBe(stream);

    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(query).not.toHaveBeenCalled();
  });

  it("handles Windows OS privacy restrictions despite granted permission", async () => {
    const query = vi.fn().mockResolvedValue({
      state: "granted",
    });

    mockPermissions(query);

    getUserMedia.mockRejectedValue(
      new DOMException(
        "Microphone blocked by OS privacy settings",
        "NotAllowedError",
      ),
    );

    await expect(requestMicrophone()).rejects.toMatchObject({
      code: "PERMISSION_DENIED",
    });

    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(query).not.toHaveBeenCalled();
  });

  it("allows microphone access after permissions change in system settings", async () => {
    const { stream } = createMockStream();

    const query = vi.fn().mockResolvedValue({
      state: "denied",
    });

    mockPermissions(query);

    getUserMedia
      .mockRejectedValueOnce(
        new DOMException("Permission denied", "NotAllowedError"),
      )
      .mockResolvedValueOnce(stream);

    await expect(requestMicrophone()).rejects.toMatchObject({
      code: "PERMISSION_DENIED",
    });

    await expect(requestMicrophone()).resolves.toBe(stream);

    expect(getUserMedia).toHaveBeenCalledTimes(2);
    expect(query).not.toHaveBeenCalled();
  });

  it("works without the Permissions API", async () => {
    const { stream } = createMockStream();

    Object.defineProperty(navigator, "permissions", {
      configurable: true,
      value: undefined,
    });

    getUserMedia.mockResolvedValue(stream);

    await expect(requestMicrophone()).resolves.toBe(stream);

    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });

  it("does not depend on unsupported permission queries", async () => {
    const { stream } = createMockStream();

    const query = vi.fn().mockRejectedValue(
      new TypeError("Unsupported permission descriptor"),
    );

    mockPermissions(query);
    getUserMedia.mockResolvedValue(stream);

    await expect(requestMicrophone()).resolves.toBe(stream);

    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(query).not.toHaveBeenCalled();
  });
});
