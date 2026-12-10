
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
  MAX_RECORDING_DURATION_MS,
  useRecordingTimer,
} from "./useRecordingTimer";

let currentTime: number;

beforeEach(() => {
  vi.useFakeTimers();

  currentTime = 1000;

  vi.spyOn(
    performance,
    "now",
  ).mockImplementation(() => currentTime);
});

afterEach(() => {
  cleanup();

  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function advanceTime(milliseconds: number): void {
  act(() => {
    currentTime += milliseconds;

    vi.advanceTimersByTime(milliseconds);
  });
}

describe("Recording timer initialization", () => {
  it("initializes with zero elapsed time", () => {
    const { result } = renderHook(() =>
      useRecordingTimer(75),
    );

    expect(result.current.elapsedMs).toBe(0);
    expect(result.current.elapsedSeconds).toBe(0);
    expect(result.current.remainingSeconds).toBe(75);
    expect(result.current.isRunning).toBe(false);
    expect(result.current.isTargetReached).toBe(false);
    expect(result.current.isMaximumReached).toBe(false);
  });

  it("supports different challenge durations", () => {
    const { result, rerender } = renderHook(
      ({ target }) => useRecordingTimer(target),
      {
        initialProps: {
          target: 60,
        },
      },
    );

    expect(result.current.remainingSeconds).toBe(60);

    rerender({
      target: 90,
    });

    expect(result.current.remainingSeconds).toBe(90);
  });
});

describe("Recording timer lifecycle", () => {
  it("starts the timer", () => {
    const { result } = renderHook(() =>
      useRecordingTimer(75),
    );

    act(() => {
      result.current.start();
    });

    expect(result.current.isRunning).toBe(true);
  });

  it("updates elapsed and remaining time", () => {
    const { result } = renderHook(() =>
      useRecordingTimer(75),
    );

    act(() => {
      result.current.start();
    });

    advanceTime(5000);

    expect(result.current.elapsedMs).toBe(5000);
    expect(result.current.elapsedSeconds).toBe(5);
    expect(result.current.remainingSeconds).toBe(70);
  });

  it("uses monotonic time instead of counting interval ticks", () => {
    const { result } = renderHook(() =>
      useRecordingTimer(75),
    );

    act(() => {
      result.current.start();
    });

    act(() => {
      currentTime += 12_500;

      vi.advanceTimersByTime(100);
    });

    expect(result.current.elapsedMs).toBe(12_500);
    expect(result.current.elapsedSeconds).toBe(12);
    expect(result.current.remainingSeconds).toBe(63);
  });

  it("prevents duplicate timer starts", () => {
    const { result } = renderHook(() =>
      useRecordingTimer(75),
    );

    act(() => {
      result.current.start();
    });

    advanceTime(5000);

    act(() => {
      result.current.start();
    });

    advanceTime(3000);

    expect(result.current.elapsedMs).toBe(8000);
    expect(result.current.isRunning).toBe(true);
  });

  it("stops and freezes the elapsed time", () => {
    const { result } = renderHook(() =>
      useRecordingTimer(75),
    );

    act(() => {
      result.current.start();
    });

    advanceTime(10_000);

    act(() => {
      result.current.stop();
    });

    advanceTime(5000);

    expect(result.current.elapsedMs).toBe(10_000);
    expect(result.current.isRunning).toBe(false);
  });

  it("returns the exact elapsed time when stopped between updates", () => {
    const { result } = renderHook(() =>
      useRecordingTimer(75),
    );

    act(() => {
      result.current.start();
    });

    advanceTime(5000);

    currentTime += 75;

    let duration = 0;

    act(() => {
      duration = result.current.stop();
    });

    expect(duration).toBe(5075);
    expect(result.current.elapsedMs).toBe(5075);
  });

  it("resets a running timer", () => {
    const { result } = renderHook(() =>
      useRecordingTimer(75),
    );

    act(() => {
      result.current.start();
    });

    advanceTime(10_000);

    act(() => {
      result.current.reset();
    });

    expect(result.current.elapsedMs).toBe(0);
    expect(result.current.remainingSeconds).toBe(75);
    expect(result.current.isRunning).toBe(false);

    advanceTime(5000);

    expect(result.current.elapsedMs).toBe(0);
  });

  it("starts a new timer after a previous recording", () => {
    const { result } = renderHook(() =>
      useRecordingTimer(75),
    );

    act(() => {
      result.current.start();
    });

    advanceTime(10_000);

    act(() => {
      result.current.stop();
      result.current.start();
    });

    advanceTime(3000);

    expect(result.current.elapsedMs).toBe(3000);
    expect(result.current.isRunning).toBe(true);
  });

  it("safely stops before starting", () => {
    const { result } = renderHook(() =>
      useRecordingTimer(75),
    );

    let duration = -1;

    act(() => {
      duration = result.current.stop();
    });

    expect(duration).toBe(0);
    expect(result.current.isRunning).toBe(false);
  });
});

describe("Recording timer duration boundaries", () => {
  it("detects the target duration", () => {
    const { result } = renderHook(() =>
      useRecordingTimer(75),
    );

    act(() => {
      result.current.start();
    });

    advanceTime(75_000);

    expect(result.current.elapsedSeconds).toBe(75);
    expect(result.current.remainingSeconds).toBe(0);
    expect(result.current.isTargetReached).toBe(true);
    expect(result.current.isRunning).toBe(true);
  });

  it("continues measuring time after the target", () => {
    const { result } = renderHook(() =>
      useRecordingTimer(60),
    );

    act(() => {
      result.current.start();
    });

    advanceTime(80_000);

    expect(result.current.elapsedSeconds).toBe(80);
    expect(result.current.remainingSeconds).toBe(0);
    expect(result.current.isTargetReached).toBe(true);
  });

  it("detects the maximum recording duration", () => {
    const { result } = renderHook(() =>
      useRecordingTimer(90),
    );

    act(() => {
      result.current.start();
    });

    advanceTime(MAX_RECORDING_DURATION_MS);

    expect(result.current.elapsedMs).toBe(
      MAX_RECORDING_DURATION_MS,
    );

    expect(result.current.isMaximumReached).toBe(true);
    expect(result.current.isRunning).toBe(false);

    expect(vi.getTimerCount()).toBe(0);
  });

  it("preserves actual elapsed time when a delayed update exceeds the limit", () => {
    const { result } = renderHook(() =>
      useRecordingTimer(90),
    );

    act(() => {
      result.current.start();
    });

    act(() => {
      currentTime += 181_000;

      vi.advanceTimersByTime(100);
    });

    expect(result.current.elapsedMs).toBe(181_000);
    expect(result.current.isMaximumReached).toBe(true);
    expect(result.current.isRunning).toBe(false);
  });

  it("does not continue updating after the maximum duration", () => {
    const { result } = renderHook(() =>
      useRecordingTimer(90),
    );

    act(() => {
      result.current.start();
    });

    advanceTime(MAX_RECORDING_DURATION_MS);
    advanceTime(5000);

    expect(result.current.elapsedMs).toBe(
      MAX_RECORDING_DURATION_MS,
    );
  });
});

describe("Recording timer resource cleanup", () => {
  it("clears the interval when the component unmounts", () => {
    const { result, unmount } = renderHook(() =>
      useRecordingTimer(75),
    );

    act(() => {
      result.current.start();
    });

    expect(vi.getTimerCount()).toBe(1);

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
