
import {
  act,
  cleanup,
  renderHook,
} from "@testing-library/react";

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  requestMicrophone,
  MicrophoneError,
} from "../media/microphone";

import {
  AudioRecorderError,
  type AudioRecording,
  type AudioRecorderOptions,
} from "../media/audioRecorder";

import {
  useAudioRecorder,
} from "./useAudioRecorder";

const mocks = vi.hoisted(() => ({
  start: vi.fn(),
  stop: vi.fn(),
  dispose: vi.fn(),
  createRecorder: vi.fn(),
}));

vi.mock("../media/microphone", async (importOriginal) => {
  const original =
    await importOriginal<
      typeof import("../media/microphone")
    >();

  return {
    ...original,
    requestMicrophone: vi.fn(),
  };
});

vi.mock("../media/audioRecorder", async (importOriginal) => {
  const original =
    await importOriginal<
      typeof import("../media/audioRecorder")
    >();

  return {
    ...original,

    AudioRecorder: class {
      start = mocks.start;
      stop = mocks.stop;
      dispose = mocks.dispose;

      constructor(
        stream: MediaStream,
        options?: AudioRecorderOptions,
      ) {
        mocks.createRecorder(
          stream,
          options,
        );
      }
    },
  };
});

function createMockStream() {
  const track = Object.assign(new EventTarget(), {
    stop: vi.fn(),
    readyState: "live" as MediaStreamTrackState,
  });

  const stream = {
    getTracks: () => [track],
  } as unknown as MediaStream;

  return {
    stream,
    track,
  };
}

function createRecording(
  durationMs = 75_000,
): AudioRecording {
  const blob = new Blob(
    ["synthetic audio"],
    { type: "audio/webm" },
  );

  return {
    blob,
    mimeType: blob.type,
    durationMs,
    sizeBytes: blob.size,
    fileName: "recording.webm",
  };
}

function getRecorderOptions(): AudioRecorderOptions {
  const options =
    mocks.createRecorder.mock.lastCall?.[1];

  if (!options) {
    throw new Error(
      "Recorder options are unavailable.",
    );
  }

  return options as AudioRecorderOptions;
}

beforeEach(() => {
  vi.resetAllMocks();

  mocks.stop.mockImplementation(async () => {
    const recording = createRecording();

    getRecorderOptions().onStop?.(
      recording,
    );

    return recording;
  });
});

afterEach(() => {
  cleanup();

  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("Audio recording state machine", () => {
  it("initializes in the idle state", () => {
    const { result } = renderHook(() =>
      useAudioRecorder(75),
    );

    expect(result.current.state).toBe("idle");
    expect(result.current.recording).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("does not request microphone access without consent", async () => {
    const { result } = renderHook(() =>
      useAudioRecorder(75),
    );

    await act(async () => {
      await result.current.requestPermission(
        false,
      );
    });

    expect(result.current.state).toBe("idle");

    expect(requestMicrophone)
      .not.toHaveBeenCalled();
  });

  it("requests permission and enters the ready state", async () => {
    const { stream } = createMockStream();

    vi.mocked(requestMicrophone)
      .mockResolvedValue(stream);

    const { result } = renderHook(() =>
      useAudioRecorder(75),
    );

    await act(async () => {
      await result.current.requestPermission(
        true,
      );
    });

    expect(result.current.state).toBe("ready");
    expect(result.current.isReady).toBe(true);
  });

  it("handles denied microphone permission", async () => {
    vi.mocked(requestMicrophone)
      .mockRejectedValue(
        new MicrophoneError(
          "PERMISSION_DENIED",
          "Permission denied.",
        ),
      );

    const { result } = renderHook(() =>
      useAudioRecorder(75),
    );

    await act(async () => {
      await result.current.requestPermission(
        true,
      );
    });

    expect(result.current.state).toBe("error");

    expect(result.current.error)
      .toMatchObject({
        code: "PERMISSION_DENIED",
      });

    expect(result.current.timer.isRunning)
      .toBe(false);
  });

  it("allows retry after permission denial", async () => {
    const { stream } = createMockStream();

    vi.mocked(requestMicrophone)
      .mockRejectedValueOnce(
        new MicrophoneError(
          "PERMISSION_DENIED",
          "Permission denied.",
        ),
      )
      .mockResolvedValueOnce(stream);

    const { result } = renderHook(() =>
      useAudioRecorder(75),
    );

    await act(async () => {
      await result.current.requestPermission(
        true,
      );
    });

    expect(result.current.state).toBe("error");

    await act(async () => {
      await result.current.requestPermission(
        true,
      );
    });

    expect(result.current.state).toBe("ready");
    expect(result.current.error).toBeNull();
  });

  it("starts recording and activates the timer", async () => {
    const { stream } = createMockStream();

    vi.mocked(requestMicrophone)
      .mockResolvedValue(stream);

    const { result } = renderHook(() =>
      useAudioRecorder(75),
    );

    await act(async () => {
      await result.current.requestPermission(
        true,
      );
    });

    act(() => {
      result.current.startRecording(true);
    });

    expect(result.current.state)
      .toBe("recording");

    expect(result.current.timer.isRunning)
      .toBe(true);

    expect(mocks.start)
      .toHaveBeenCalledTimes(1);
  });

  it("does not start recording without active consent", async () => {
    const { stream, track } =
      createMockStream();

    vi.mocked(requestMicrophone)
      .mockResolvedValue(stream);

    const { result } = renderHook(() =>
      useAudioRecorder(75),
    );

    await act(async () => {
      await result.current.requestPermission(
        true,
      );
    });

    act(() => {
      result.current.startRecording(false);
    });

    expect(mocks.start)
      .not.toHaveBeenCalled();

    expect(result.current.state).toBe("idle");

    expect(track.stop)
      .toHaveBeenCalledTimes(1);
  });

  it("prevents starting before permission is granted", () => {
    const { result } = renderHook(() =>
      useAudioRecorder(75),
    );

    act(() => {
      result.current.startRecording(true);
    });

    expect(mocks.start)
      .not.toHaveBeenCalled();

    expect(result.current.state).toBe("idle");
  });

  it("prevents duplicate recording starts", async () => {
    const { stream } = createMockStream();

    vi.mocked(requestMicrophone)
      .mockResolvedValue(stream);

    const { result } = renderHook(() =>
      useAudioRecorder(75),
    );

    await act(async () => {
      await result.current.requestPermission(
        true,
      );
    });

    act(() => {
      result.current.startRecording(true);
      result.current.startRecording(true);
    });

    expect(mocks.start)
      .toHaveBeenCalledTimes(1);
  });

  it("stops recording and enters the review state", async () => {
    const { stream } = createMockStream();

    vi.mocked(requestMicrophone)
      .mockResolvedValue(stream);

    const { result } = renderHook(() =>
      useAudioRecorder(75),
    );

    await act(async () => {
      await result.current.requestPermission(
        true,
      );
    });

    act(() => {
      result.current.startRecording(true);
    });

    await act(async () => {
      await result.current.stopRecording();
    });

    expect(result.current.state)
      .toBe("review");

    expect(result.current.recording)
      .toMatchObject({
        durationMs: 75_000,
        mimeType: "audio/webm",
        fileName: "recording.webm",
      });

    expect(result.current.timer.isRunning)
      .toBe(false);
  });

  it("handles recording errors", async () => {
    const { stream } = createMockStream();

    vi.mocked(requestMicrophone)
      .mockResolvedValue(stream);

    const { result } = renderHook(() =>
      useAudioRecorder(75),
    );

    await act(async () => {
      await result.current.requestPermission(
        true,
      );
    });

    act(() => {
      result.current.startRecording(true);
    });

    act(() => {
      getRecorderOptions().onError?.(
        new AudioRecorderError(
          "RECORDING_FAILED",
          "Recording failed.",
        ),
      );
    });

    expect(result.current.state).toBe("error");

    expect(result.current.error)
      .toMatchObject({
        code: "RECORDING_FAILED",
      });

    expect(result.current.timer.isRunning)
      .toBe(false);

    expect(mocks.dispose)
      .toHaveBeenCalledTimes(1);
  });

  it("resets the recording state and timer", async () => {
    const { stream } = createMockStream();

    vi.mocked(requestMicrophone)
      .mockResolvedValue(stream);

    const { result } = renderHook(() =>
      useAudioRecorder(75),
    );

    await act(async () => {
      await result.current.requestPermission(
        true,
      );
    });

    act(() => {
      result.current.startRecording(true);
    });

    await act(async () => {
      await result.current.stopRecording();
    });

    act(() => {
      result.current.reset();
    });

    expect(result.current.state).toBe("idle");
    expect(result.current.recording).toBeNull();
    expect(result.current.error).toBeNull();

    expect(result.current.timer.elapsedMs)
      .toBe(0);
  });
});

describe("Audio recording resource management", () => {
  it("releases microphone tracks when leaving the ready state", async () => {
    const { stream, track } =
      createMockStream();

    vi.mocked(requestMicrophone)
      .mockResolvedValue(stream);

    const { result, unmount } = renderHook(() =>
      useAudioRecorder(75),
    );

    await act(async () => {
      await result.current.requestPermission(
        true,
      );
    });

    unmount();

    expect(track.stop)
      .toHaveBeenCalledTimes(1);
  });

  it("disposes the active recorder when unmounted", async () => {
    const { stream } = createMockStream();

    vi.mocked(requestMicrophone)
      .mockResolvedValue(stream);

    const { result, unmount } = renderHook(() =>
      useAudioRecorder(75),
    );

    await act(async () => {
      await result.current.requestPermission(
        true,
      );
    });

    act(() => {
      result.current.startRecording(true);
    });

    unmount();

    expect(mocks.dispose)
      .toHaveBeenCalledTimes(1);
  });

  it("releases late microphone access after unmounting", async () => {
    const { stream, track } =
      createMockStream();

    let resolvePermission!: (
      stream: MediaStream,
    ) => void;

    vi.mocked(requestMicrophone)
      .mockReturnValue(
        new Promise<MediaStream>((resolve) => {
          resolvePermission = resolve;
        }),
      );

    const { result, unmount } = renderHook(() =>
      useAudioRecorder(75),
    );

    let pending!: Promise<void>;

    act(() => {
      pending =
        result.current.requestPermission(true);
    });

    expect(result.current.state)
      .toBe("requesting");

    unmount();

    resolvePermission(stream);

    await pending;

    expect(track.stop)
      .toHaveBeenCalledTimes(1);
  });

  it("prevents duplicate permission requests", async () => {
    const { stream } = createMockStream();

    let resolvePermission!: (
      stream: MediaStream,
    ) => void;

    vi.mocked(requestMicrophone)
      .mockReturnValue(
        new Promise<MediaStream>((resolve) => {
          resolvePermission = resolve;
        }),
      );

    const { result } = renderHook(() =>
      useAudioRecorder(75),
    );

    let pending!: Promise<void>;

    act(() => {
      pending =
        result.current.requestPermission(true);

      void result.current.requestPermission(
        true,
      );
    });

    expect(requestMicrophone)
      .toHaveBeenCalledTimes(1);

    await act(async () => {
      resolvePermission(stream);
      await pending;
    });

    expect(result.current.state).toBe("ready");
  });

  it("releases late microphone access after reset", async () => {
    const { stream, track } =
      createMockStream();

    let resolvePermission!: (
      stream: MediaStream,
    ) => void;

    vi.mocked(requestMicrophone)
      .mockReturnValue(
        new Promise<MediaStream>((resolve) => {
          resolvePermission = resolve;
        }),
      );

    const { result } = renderHook(() =>
      useAudioRecorder(75),
    );

    let pending!: Promise<void>;

    act(() => {
      pending =
        result.current.requestPermission(true);
    });

    act(() => {
      result.current.reset();
    });

    await act(async () => {
      resolvePermission(stream);
      await pending;
    });

    expect(result.current.state).toBe("idle");

    expect(track.stop)
      .toHaveBeenCalledTimes(1);
  });

  it("ignores recorder callbacks after reset", async () => {
    const { stream } = createMockStream();

    vi.mocked(requestMicrophone)
      .mockResolvedValue(stream);

    const { result } = renderHook(() =>
      useAudioRecorder(75),
    );

    await act(async () => {
      await result.current.requestPermission(
        true,
      );
    });

    act(() => {
      result.current.startRecording(true);
    });

    const options = getRecorderOptions();

    act(() => {
      result.current.reset();
    });

    act(() => {
      options.onStop?.(createRecording());

      options.onError?.(
        new AudioRecorderError(
          "RECORDING_FAILED",
          "Late error.",
        ),
      );
    });

    expect(result.current.state).toBe("idle");
    expect(result.current.recording).toBeNull();
    expect(result.current.error).toBeNull();
  });
});

describe("Audio recording safety and concurrency", () => {
  async function prepareRecording() {
    const { stream } = createMockStream();

    vi.mocked(requestMicrophone)
      .mockResolvedValue(stream);

    const hook = renderHook(() =>
      useAudioRecorder(75),
    );

    await act(async () => {
      await hook.result.current.requestPermission(true);
    });

    act(() => {
      hook.result.current.startRecording(true);
    });

    return hook;
  }

  it("automatically requests recording stop at the maximum duration", async () => {
    vi.useFakeTimers();

    let now = 1000;

    vi.spyOn(performance, "now")
      .mockImplementation(() => now);

    const { result } = await prepareRecording();

    await act(async () => {
      now += 180_000;

      vi.advanceTimersByTime(100);
    });

    expect(mocks.stop)
      .toHaveBeenCalledTimes(1);

    expect(result.current.state)
      .toBe("review");

    expect(result.current.timer.isRunning)
      .toBe(false);
  });

  it("detects the challenge target independently of the maximum duration", async () => {
    vi.useFakeTimers();

    let now = 1000;

    vi.spyOn(performance, "now")
      .mockImplementation(() => now);

    const { result } = await prepareRecording();

    act(() => {
      now += 75_000;

      vi.advanceTimersByTime(100);
    });

    expect(result.current.timer.isTargetReached)
      .toBe(true);

    expect(result.current.timer.remainingSeconds)
      .toBe(0);

    expect(result.current.timer.isMaximumReached)
      .toBe(false);
  });

  it("prevents duplicate recording stop requests", async () => {
    const { result } = await prepareRecording();

    let resolveStop!: (
      recording: AudioRecording,
    ) => void;

    mocks.stop.mockReturnValueOnce(
      new Promise<AudioRecording>((resolve) => {
        resolveStop = resolve;
      }),
    );

    let pending!: Promise<void>;

    act(() => {
      pending = result.current.stopRecording();

      void result.current.stopRecording();
    });

    expect(result.current.state)
      .toBe("stopping");

    expect(mocks.stop)
      .toHaveBeenCalledTimes(1);

    await act(async () => {
      const recording = createRecording();

      getRecorderOptions().onStop?.(recording);

      resolveStop(recording);

      await pending;
    });

    expect(result.current.state)
      .toBe("review");
  });

  it("ignores recording completion after cancellation", async () => {
    const { result } = await prepareRecording();

    let resolveStop!: (
      recording: AudioRecording,
    ) => void;

    mocks.stop.mockReturnValueOnce(
      new Promise<AudioRecording>((resolve) => {
        resolveStop = resolve;
      }),
    );

    let pending!: Promise<void>;

    act(() => {
      pending = result.current.stopRecording();
    });

    const options = getRecorderOptions();

    act(() => {
      result.current.reset();
    });

    await act(async () => {
      const recording = createRecording();

      options.onStop?.(recording);

      resolveStop(recording);

      await pending;
    });

    expect(result.current.state)
      .toBe("idle");

    expect(result.current.recording)
      .toBeNull();

    expect(mocks.dispose)
      .toHaveBeenCalledTimes(1);
  });

  it("discards active recording when consent is revoked through reset", async () => {
    const { result } = await prepareRecording();

    act(() => {
      result.current.reset();
    });

    expect(result.current.state)
      .toBe("idle");

    expect(result.current.recording)
      .toBeNull();

    expect(result.current.timer.isRunning)
      .toBe(false);

    expect(result.current.timer.elapsedMs)
      .toBe(0);

    expect(mocks.dispose)
      .toHaveBeenCalledTimes(1);
  });
});

it("recovers when the microphone disconnects before recording starts", async () => {
  const { stream, track } = createMockStream();
  vi.mocked(requestMicrophone).mockResolvedValue(stream);
  const { result } = renderHook(() => useAudioRecorder(75));
  await act(async () => { await result.current.requestPermission(true); });
  act(() => { track.dispatchEvent(new Event("ended")); });
  expect(result.current.state).toBe("error");
  expect(result.current.error).toMatchObject({ code: "MICROPHONE_INTERRUPTED" });
  expect(track.stop).toHaveBeenCalledTimes(1);
  expect(mocks.start).not.toHaveBeenCalled();
});
