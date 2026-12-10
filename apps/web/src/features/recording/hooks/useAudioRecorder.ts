
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  requestMicrophone,
  releaseMicrophone,
  normalizeMicrophoneError,
  type MicrophoneError,
} from "../media/microphone";

import {
  AudioRecorder,
  AudioRecorderError,
  type AudioRecording,
} from "../media/audioRecorder";

import {
  useRecordingTimer,
} from "./useRecordingTimer";

export type AudioRecorderState =
  | "idle"
  | "requesting"
  | "ready"
  | "recording"
  | "stopping"
  | "review"
  | "error";

export type RecordingError =
  | MicrophoneError
  | AudioRecorderError;

export function useAudioRecorder(
  targetSeconds: number,
) {
  const [state, setState] =
    useState<AudioRecorderState>("idle");

  const [recording, setRecording] =
    useState<AudioRecording | null>(null);

  const [error, setError] =
    useState<RecordingError | null>(null);

  const stateRef =
    useRef<AudioRecorderState>("idle");

  const streamRef =
    useRef<MediaStream | null>(null);

  const readyTrackCleanupRef = useRef<(() => void) | null>(null);

  const recorderRef =
    useRef<AudioRecorder | null>(null);

  const mountedRef = useRef(false);

  const operationRef = useRef(0);

  const timer = useRecordingTimer(
    targetSeconds,
  );

  const {
    start: startTimer,
    stop: stopTimer,
    reset: resetTimer,
    isMaximumReached,
  } = timer;

  const transition = useCallback(
    (nextState: AudioRecorderState) => {
      stateRef.current = nextState;

      if (mountedRef.current) {
        setState(nextState);
      }
    },
    [],
  );

  const cleanupResources = useCallback(() => {
    readyTrackCleanupRef.current?.();
    readyTrackCleanupRef.current = null;
    const recorder = recorderRef.current;

    recorderRef.current = null;

    if (recorder) {
      recorder.dispose();
    }

    const stream = streamRef.current;

    streamRef.current = null;

    if (stream) {
      releaseMicrophone(stream);
    }
  }, []);

  const isCurrentOperation = useCallback(
    (operation: number): boolean =>
      mountedRef.current &&
      operationRef.current === operation,
    [],
  );

  const handleFailure = useCallback(
    (failure: RecordingError) => {
      if (!mountedRef.current) {
        return;
      }

      operationRef.current += 1;

      stopTimer();

      cleanupResources();

      setRecording(null);
      setError(failure);

      transition("error");
    },
    [
      cleanupResources,
      stopTimer,
      transition,
    ],
  );

  const handleCompletedRecording = useCallback(
    (result: AudioRecording) => {
      if (!mountedRef.current) {
        return;
      }

      stopTimer();

      recorderRef.current = null;

      setRecording(result);
      setError(null);

      transition("review");
    },
    [stopTimer, transition],
  );

  const requestPermission = useCallback(
    async (hasConsent: boolean): Promise<void> => {
      if (!mountedRef.current || !hasConsent) {
        return;
      }

      if (
        stateRef.current !== "idle" &&
        stateRef.current !== "error"
      ) {
        return;
      }

      const operation =
        ++operationRef.current;

      cleanupResources();

      setError(null);
      setRecording(null);

      resetTimer();

      transition("requesting");

      try {
        const stream =
          await requestMicrophone();

        if (!isCurrentOperation(operation)) {
          releaseMicrophone(stream);
          return;
        }

        streamRef.current = stream;
        const tracks = stream.getTracks();
        const onEnded = () => {
          if (isCurrentOperation(operation)) {
            handleFailure(new AudioRecorderError("MICROPHONE_INTERRUPTED", "The microphone was disconnected."));
          }
        };
        for (const track of tracks) track.addEventListener("ended", onEnded);
        readyTrackCleanupRef.current = () => {
          for (const track of tracks) track.removeEventListener("ended", onEnded);
        };
        if (tracks.some((track) => track.readyState === "ended")) {
          onEnded();
          return;
        }

        transition("ready");
      } catch (failure) {
        if (!isCurrentOperation(operation)) {
          return;
        }

        handleFailure(
          normalizeMicrophoneError(failure),
        );
      }
    },
    [
      cleanupResources,
      handleFailure,
      isCurrentOperation,
      resetTimer,
      transition,
    ],
  );

  const startRecording = useCallback(
    (hasConsent: boolean): void => {
      if (
        !mountedRef.current ||
        stateRef.current !== "ready"
      ) {
        return;
      }

      if (!hasConsent) {
        cleanupResources();
        resetTimer();
        transition("idle");
        return;
      }

      const stream = streamRef.current;

      if (!stream) {
        handleFailure(
          new AudioRecorderError(
            "INVALID_STATE",
            "No microphone stream is available.",
          ),
        );

        return;
      }

      const operation =
        ++operationRef.current;

      readyTrackCleanupRef.current?.();
      readyTrackCleanupRef.current = null;

      // Transfer stream ownership to AudioRecorder.
      streamRef.current = null;

      try {
        const recorder = new AudioRecorder(
          stream,
          {
            onStop: (result) => {
              if (isCurrentOperation(operation)) {
                handleCompletedRecording(result);
              }
            },

            onError: (failure) => {
              if (isCurrentOperation(operation)) {
                handleFailure(failure);
              }
            },
          },
        );

        recorderRef.current = recorder;

        recorder.start();

        if (!isCurrentOperation(operation)) {
          return;
        }

        startTimer();

        transition("recording");
      } catch (failure) {
        handleFailure(
          failure instanceof AudioRecorderError
            ? failure
            : new AudioRecorderError(
                "START_FAILED",
                "Could not start recording.",
              ),
        );
      }
    },
    [
      cleanupResources,
      handleCompletedRecording,
      handleFailure,
      isCurrentOperation,
      resetTimer,
      startTimer,
      transition,
    ],
  );

  const stopRecording = useCallback(
    async (): Promise<void> => {
      if (
        !mountedRef.current ||
        stateRef.current !== "recording"
      ) {
        return;
      }

      const recorder = recorderRef.current;

      if (!recorder) {
        return;
      }

      const operation =
        operationRef.current;

      transition("stopping");

      stopTimer();

      try {
        await recorder.stop();

        // Successful completion is handled
        // by the recorder's onStop callback.
      } catch (failure) {
        if (!isCurrentOperation(operation)) {
          return;
        }

        handleFailure(
          failure instanceof AudioRecorderError
            ? failure
            : new AudioRecorderError(
                "STOP_FAILED",
                "Could not stop recording.",
              ),
        );
      }
    },
    [
      handleFailure,
      isCurrentOperation,
      stopTimer,
      transition,
    ],
  );

  const reset = useCallback(() => {
    if (!mountedRef.current) {
      return;
    }

    operationRef.current += 1;

    cleanupResources();

    resetTimer();

    setRecording(null);
    setError(null);

    transition("idle");
  }, [
    cleanupResources,
    resetTimer,
    transition,
  ]);

  useEffect(() => {
    if (
      isMaximumReached &&
      stateRef.current === "recording"
    ) {
      void stopRecording();
    }
  }, [
    isMaximumReached,
    stopRecording,
  ]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      operationRef.current += 1;

      cleanupResources();
    };
  }, [cleanupResources]);

  return {
    state,
    recording,
    error,
    timer,

    requestPermission,
    startRecording,
    stopRecording,

    reset,

    isRequesting:
      state === "requesting",

    isReady:
      state === "ready",

    isRecording:
      state === "recording",

    isStopping:
      state === "stopping",

    isReviewing:
      state === "review",
  };
}
