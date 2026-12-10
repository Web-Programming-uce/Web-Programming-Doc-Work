
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

export const MAX_RECORDING_DURATION_MS = 180_000;

const TIMER_UPDATE_INTERVAL_MS = 100;

export function useRecordingTimer(
  targetSeconds: number,
) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  const startedAtRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);

  const intervalRef = useRef<
    ReturnType<typeof setInterval> | null
  >(null);

  const clearTimerInterval = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const updateElapsed = useCallback((): number => {
    if (startedAtRef.current === null) {
      return elapsedRef.current;
    }

    const currentElapsed = Math.max(
      0,
      Math.round(
        performance.now() - startedAtRef.current,
      ),
    );

    elapsedRef.current = currentElapsed;
    setElapsedMs(currentElapsed);

    if (
      currentElapsed >= MAX_RECORDING_DURATION_MS
    ) {
      clearTimerInterval();

      startedAtRef.current = null;

      setIsRunning(false);
    }

    return currentElapsed;
  }, [clearTimerInterval]);

  const start = useCallback(() => {
    if (startedAtRef.current !== null) {
      return;
    }

    clearTimerInterval();

    elapsedRef.current = 0;

    setElapsedMs(0);

    startedAtRef.current = performance.now();

    setIsRunning(true);

    intervalRef.current = setInterval(
      updateElapsed,
      TIMER_UPDATE_INTERVAL_MS,
    );
  }, [clearTimerInterval, updateElapsed]);

  const stop = useCallback((): number => {
    const finalElapsed = updateElapsed();

    clearTimerInterval();

    startedAtRef.current = null;

    setIsRunning(false);

    return finalElapsed;
  }, [clearTimerInterval, updateElapsed]);

  const reset = useCallback(() => {
    clearTimerInterval();

    startedAtRef.current = null;
    elapsedRef.current = 0;

    setElapsedMs(0);
    setIsRunning(false);
  }, [clearTimerInterval]);

  useEffect(() => {
    return () => {
      clearTimerInterval();
      startedAtRef.current = null;
    };
  }, [clearTimerInterval]);

  const targetMs = targetSeconds * 1000;

  const remainingMs = Math.max(
    0,
    targetMs - elapsedMs,
  );

  return {
    elapsedMs,

    elapsedSeconds: Math.floor(
      elapsedMs / 1000,
    ),

    remainingMs,

    remainingSeconds: Math.ceil(
      remainingMs / 1000,
    ),

    isRunning,

    isTargetReached: elapsedMs >= targetMs,

    isMaximumReached:
      elapsedMs >= MAX_RECORDING_DURATION_MS,

    start,
    stop,
    reset,
  };
}
