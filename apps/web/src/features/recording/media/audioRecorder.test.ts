
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { AudioRecorder } from "./audioRecorder";

class MockMediaRecorder extends EventTarget {
  static instances: MockMediaRecorder[] = [];

  static isTypeSupported = vi.fn(
    (mimeType: string) =>
      mimeType === "audio/webm;codecs=opus",
  );

  state: RecordingState = "inactive";
  mimeType: string;

  constructor(
    _stream: MediaStream,
    options?: MediaRecorderOptions,
  ) {
    super();

    this.mimeType =
      options?.mimeType ?? "audio/webm";

    MockMediaRecorder.instances.push(this);
  }

  start = vi.fn(() => {
    this.state = "recording";
  });

  stop = vi.fn(() => {
    this.state = "inactive";
  });

  emitData(data: Blob): void {
    const event = new Event("dataavailable");

    Object.defineProperty(event, "data", {
      value: data,
    });

    this.dispatchEvent(event);
  }

  emitStop(): void {
    this.state = "inactive";
    this.dispatchEvent(new Event("stop"));
  }

  emitError(): void {
    this.dispatchEvent(new Event("error"));
  }
}

function createMockStream() {
  const track = Object.assign(new EventTarget(), {
    stop: vi.fn(),
    readyState: "live" as MediaStreamTrackState,
  });

  const stream = {
    getTracks: vi.fn(() => [track]),
  } as unknown as MediaStream;

  return {
    stream,
    track,
  };
}

function getRecorder(): MockMediaRecorder {
  const recorder =
    MockMediaRecorder.instances.at(-1);

  if (!recorder) {
    throw new Error(
      "No mock recorder was created.",
    );
  }

  return recorder;
}

function createChunk(
  content = "synthetic audio",
): Blob {
  return new Blob([content], {
    type: "audio/webm",
  });
}

beforeEach(() => {
  MockMediaRecorder.instances = [];

  MockMediaRecorder.isTypeSupported
    .mockReset()
    .mockImplementation(
      (mimeType: string) =>
        mimeType === "audio/webm;codecs=opus",
    );

  vi.stubGlobal(
    "MediaRecorder",
    MockMediaRecorder,
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Audio recorder initialization", () => {
  it("initializes using a supported MIME type", () => {
    const { stream } = createMockStream();

    const recorder = new AudioRecorder(stream);

    expect(recorder.state).toBe("inactive");

    expect(getRecorder().mimeType).toBe(
      "audio/webm;codecs=opus",
    );

    recorder.dispose();
  });

  it("falls back to the browser default format", () => {
    MockMediaRecorder.isTypeSupported
      .mockReturnValue(false);

    const { stream } = createMockStream();

    const recorder = new AudioRecorder(stream);

    expect(getRecorder().mimeType).toBe(
      "audio/webm",
    );

    recorder.dispose();
  });

  it("releases microphone tracks when MediaRecorder is unavailable", () => {
    vi.stubGlobal("MediaRecorder", undefined);

    const { stream, track } = createMockStream();

    expect(() => new AudioRecorder(stream))
      .toThrow(
        expect.objectContaining({
          code: "UNSUPPORTED",
        }),
      );

    expect(track.stop).toHaveBeenCalledTimes(1);
  });

  it("releases microphone tracks when initialization fails", () => {
    class FailingRecorder {
      static isTypeSupported() {
        return true;
      }

      constructor() {
        throw new Error("Initialization failed");
      }
    }

    vi.stubGlobal(
      "MediaRecorder",
      FailingRecorder,
    );

    const { stream, track } = createMockStream();

    expect(() => new AudioRecorder(stream))
      .toThrow(
        expect.objectContaining({
          code: "START_FAILED",
        }),
      );

    expect(track.stop).toHaveBeenCalledTimes(1);
  });
});

describe("Audio recorder lifecycle", () => {
  it("starts recording with a one-second timeslice", () => {
    const { stream } = createMockStream();

    const recorder = new AudioRecorder(stream);

    recorder.start();

    expect(recorder.state).toBe("recording");

    expect(getRecorder().start)
      .toHaveBeenCalledWith(1000);

    recorder.dispose();
  });

  it("prevents duplicate recording starts", () => {
    const { stream } = createMockStream();

    const recorder = new AudioRecorder(stream);

    recorder.start();

    expect(() => recorder.start())
      .toThrow(
        expect.objectContaining({
          code: "INVALID_STATE",
        }),
      );

    expect(getRecorder().start)
      .toHaveBeenCalledTimes(1);

    recorder.dispose();
  });

  it("rejects stopping before recording starts", async () => {
    const { stream } = createMockStream();

    const recorder = new AudioRecorder(stream);

    await expect(recorder.stop())
      .rejects.toMatchObject({
        code: "INVALID_STATE",
      });

    recorder.dispose();
  });

  it("combines audio chunks into a complete recording", async () => {
    const { stream, track } = createMockStream();

    const onStop = vi.fn();

    const recorder = new AudioRecorder(
      stream,
      { onStop },
    );

    const now = vi.spyOn(
      performance,
      "now",
    );

    now.mockReturnValue(1000);

    recorder.start();

    const nativeRecorder = getRecorder();

    const firstChunk = createChunk("first");
    const secondChunk = createChunk("second");

    nativeRecorder.emitData(firstChunk);

    now.mockReturnValue(76000);

    const resultPromise = recorder.stop();

    nativeRecorder.emitData(secondChunk);
    nativeRecorder.emitStop();

    const result = await resultPromise;

    expect(result.blob).toBeInstanceOf(Blob);

    expect(result.sizeBytes).toBe(
      firstChunk.size + secondChunk.size,
    );

    expect(result.durationMs).toBe(75000);

    expect(result.mimeType).toBe(
      "audio/webm;codecs=opus",
    );

    expect(result.fileName).toBe(
      "recording.webm",
    );

    expect(onStop)
      .toHaveBeenCalledExactlyOnceWith(result);

    expect(track.stop)
      .toHaveBeenCalledTimes(1);
  });

  it("ignores empty audio chunks", async () => {
    const { stream } = createMockStream();

    const recorder = new AudioRecorder(stream);

    recorder.start();

    const nativeRecorder = getRecorder();
    const chunk = createChunk();

    nativeRecorder.emitData(new Blob([]));
    nativeRecorder.emitData(chunk);

    const resultPromise = recorder.stop();

    nativeRecorder.emitStop();

    const result = await resultPromise;

    expect(result.sizeBytes).toBe(chunk.size);
  });

  it("rejects duplicate stop requests", async () => {
    const { stream } = createMockStream();

    const recorder = new AudioRecorder(stream);

    recorder.start();

    const nativeRecorder = getRecorder();

    nativeRecorder.emitData(createChunk());

    const firstStop = recorder.stop();

    await expect(recorder.stop())
      .rejects.toMatchObject({
        code: "INVALID_STATE",
      });

    nativeRecorder.emitStop();

    await expect(firstStop).resolves.toBeDefined();

    expect(nativeRecorder.stop)
      .toHaveBeenCalledTimes(1);
  });

  it("prevents reuse after a completed recording", async () => {
    const { stream } = createMockStream();

    const recorder = new AudioRecorder(stream);

    recorder.start();

    getRecorder().emitData(createChunk());

    const resultPromise = recorder.stop();

    getRecorder().emitStop();

    await resultPromise;

    expect(() => recorder.start())
      .toThrow(
        expect.objectContaining({
          code: "INVALID_STATE",
        }),
      );
  });

  it("handles recording completion initiated by the platform", () => {
    const { stream, track } = createMockStream();

    const onStop = vi.fn();

    const recorder = new AudioRecorder(
      stream,
      { onStop },
    );

    recorder.start();

    getRecorder().emitData(createChunk());
    getRecorder().emitStop();

    expect(onStop)
      .toHaveBeenCalledTimes(1);

    expect(track.stop)
      .toHaveBeenCalledTimes(1);
  });
});

describe("Audio recorder error handling", () => {
  it("rejects an empty recording", async () => {
    const { stream, track } = createMockStream();

    const onError = vi.fn();

    const recorder = new AudioRecorder(
      stream,
      { onError },
    );

    recorder.start();

    const resultPromise = recorder.stop();

    const assertion = expect(resultPromise)
      .rejects.toMatchObject({
        code: "EMPTY_RECORDING",
      });

    getRecorder().emitStop();

    await assertion;

    expect(onError)
      .toHaveBeenCalledTimes(1);

    expect(track.stop)
      .toHaveBeenCalledTimes(1);
  });

  it("rejects unsupported recorded audio formats", async () => {
    const { stream, track } = createMockStream();

    const recorder = new AudioRecorder(stream);

    recorder.start();

    getRecorder().mimeType = "video/mp4";

    getRecorder().emitData(
      new Blob(["invalid format"], {
        type: "video/mp4",
      }),
    );

    const resultPromise = recorder.stop();

    const assertion = expect(resultPromise)
      .rejects.toMatchObject({
        code: "UNSUPPORTED_FORMAT",
      });

    getRecorder().emitStop();

    await assertion;

    expect(track.stop)
      .toHaveBeenCalledTimes(1);
  });

  it("handles errors during active recording", () => {
    const { stream, track } = createMockStream();

    const onError = vi.fn();

    const recorder = new AudioRecorder(
      stream,
      { onError },
    );

    recorder.start();

    getRecorder().emitError();

    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({
        code: "RECORDING_FAILED",
      }),
    );

    expect(track.stop)
      .toHaveBeenCalledTimes(1);
  });

  it("rejects a pending stop when recording fails", async () => {
    const { stream, track } = createMockStream();

    const recorder = new AudioRecorder(stream);

    recorder.start();

    const resultPromise = recorder.stop();

    const assertion = expect(resultPromise)
      .rejects.toMatchObject({
        code: "RECORDING_FAILED",
      });

    getRecorder().emitError();

    await assertion;

    expect(track.stop)
      .toHaveBeenCalledTimes(1);
  });

  it("releases resources when recording cannot start", () => {
    const { stream, track } = createMockStream();

    const recorder = new AudioRecorder(stream);

    getRecorder().start.mockImplementationOnce(
      () => {
        throw new Error("Cannot start");
      },
    );

    expect(() => recorder.start())
      .toThrow(
        expect.objectContaining({
          code: "START_FAILED",
        }),
      );

    expect(track.stop)
      .toHaveBeenCalledTimes(1);
  });

  it("handles failure when stopping the recorder", async () => {
    const { stream, track } = createMockStream();

    const recorder = new AudioRecorder(stream);

    recorder.start();

    getRecorder().stop.mockImplementationOnce(
      () => {
        throw new Error("Cannot stop");
      },
    );

    await expect(recorder.stop())
      .rejects.toMatchObject({
        code: "STOP_FAILED",
      });

    expect(track.stop)
      .toHaveBeenCalledTimes(1);
  });
});

describe("Audio recorder resource cleanup", () => {
  it("releases microphone tracks when disposed before recording", () => {
    const { stream, track } = createMockStream();

    const recorder = new AudioRecorder(stream);

    recorder.dispose();

    expect(track.stop)
      .toHaveBeenCalledTimes(1);
  });

  it("stops active recording when disposed", () => {
    const { stream, track } = createMockStream();

    const recorder = new AudioRecorder(stream);

    recorder.start();
    recorder.dispose();

    expect(getRecorder().stop)
      .toHaveBeenCalledTimes(1);

    expect(track.stop)
      .toHaveBeenCalledTimes(1);
  });

  it("rejects pending recording completion when disposed", async () => {
    const { stream, track } = createMockStream();

    const recorder = new AudioRecorder(stream);

    recorder.start();

    const resultPromise = recorder.stop();

    const assertion = expect(resultPromise)
      .rejects.toMatchObject({
        code: "CANCELLED",
      });

    recorder.dispose();

    await assertion;

    expect(track.stop)
      .toHaveBeenCalledTimes(1);
  });

  it("allows repeated disposal without releasing tracks twice", () => {
    const { stream, track } = createMockStream();

    const recorder = new AudioRecorder(stream);

    recorder.dispose();
    recorder.dispose();

    expect(track.stop)
      .toHaveBeenCalledTimes(1);
  });

  it("ignores late events after disposal", () => {
    const { stream } = createMockStream();

    const onStop = vi.fn();
    const onError = vi.fn();

    const recorder = new AudioRecorder(
      stream,
      { onStop, onError },
    );

    recorder.start();
    recorder.dispose();

    getRecorder().emitData(createChunk());
    getRecorder().emitStop();
    getRecorder().emitError();

    expect(onStop).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });
});

describe("Capture safety limits", () => {
  it("rejects cumulative chunks exceeding the maximum and releases tracks", () => {
    const { stream, track } = createMockStream();
    const onError = vi.fn();
    const onStop = vi.fn();
    const recorder = new AudioRecorder(stream, { onError, onStop });
    recorder.start();
    const native = getRecorder();
    native.emitData(new Blob([new Uint8Array(10 * 1024 * 1024)]));
    expect(onError).not.toHaveBeenCalled();
    native.emitData(new Blob(["x"]));
    native.emitStop();
    expect(onError).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ code: "FILE_TOO_LARGE" }));
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(onStop).not.toHaveBeenCalled();
  });

  it("accepts exactly the maximum size", async () => {
    const { stream } = createMockStream();
    const recorder = new AudioRecorder(stream);
    recorder.start();
    getRecorder().emitData(new Blob([new Uint8Array(10 * 1024 * 1024)]));
    const pending = recorder.stop();
    getRecorder().emitStop();
    await expect(pending).resolves.toMatchObject({ sizeBytes: 10 * 1024 * 1024 });
  });

  it("discards a capture when a track ends", () => {
    const { stream, track } = createMockStream();
    const onError = vi.fn();
    const onStop = vi.fn();
    const recorder = new AudioRecorder(stream, { onError, onStop });
    recorder.start();
    track.dispatchEvent(new Event("ended"));
    track.dispatchEvent(new Event("ended"));
    getRecorder().emitStop();
    expect(onError).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ code: "MICROPHONE_INTERRUPTED" }));
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(onStop).not.toHaveBeenCalled();
  });

  it("rejects a pending stop after the platform fails to finish", async () => {
    vi.useFakeTimers();
    try {
      const { stream, track } = createMockStream();
      const recorder = new AudioRecorder(stream);
      recorder.start();
      const pending = recorder.stop();
      const assertion = expect(pending).rejects.toMatchObject({ code: "STOP_TIMEOUT" });
      vi.advanceTimersByTime(5000);
      await assertion;
      expect(track.stop).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
