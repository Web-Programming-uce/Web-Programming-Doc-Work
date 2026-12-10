
import {
  getAudioExtension,
  selectSupportedMimeType,
} from "./audioFormat";

import { releaseMicrophone } from "./microphone";
import { MAX_AUDIO_SIZE_BYTES } from "./recordingLimits";

const STOP_TIMEOUT_MS = 5000;

export interface AudioRecording {
  blob: Blob;
  mimeType: string;
  durationMs: number;
  sizeBytes: number;
  fileName: string;
}

export type AudioRecorderErrorCode =
  | "UNSUPPORTED"
  | "INVALID_STATE"
  | "START_FAILED"
  | "STOP_FAILED"
  | "RECORDING_FAILED"
  | "EMPTY_RECORDING"
  | "UNSUPPORTED_FORMAT"
  | "CANCELLED"
  | "FILE_TOO_LARGE"
  | "MICROPHONE_INTERRUPTED"
  | "STOP_TIMEOUT";

export class AudioRecorderError extends Error {
  readonly code: AudioRecorderErrorCode;

  constructor(code: AudioRecorderErrorCode, message: string) {
    super(message);
    this.name = "AudioRecorderError";
    this.code = code;
  }
}

export interface AudioRecorderOptions {
  onError?: (error: AudioRecorderError) => void;
  onStop?: (recording: AudioRecording) => void;
}

export class AudioRecorder {
  private readonly stream: MediaStream;
  private readonly recorder: MediaRecorder;
  private readonly options: AudioRecorderOptions;

  private chunks: Blob[] = [];
  private sizeBytes = 0;
  private stopTimeout?: ReturnType<typeof setTimeout>;
  private readonly tracks: MediaStreamTrack[];
  private startedAt: number | null = null;
  private stoppedAt: number | null = null;

  private started = false;
  private disposed = false;
  private settled = false;

  private resolveStop?: (recording: AudioRecording) => void;
  private rejectStop?: (error: AudioRecorderError) => void;

  constructor(
    stream: MediaStream,
    options: AudioRecorderOptions = {},
  ) {
    this.stream = stream;
    this.options = options;
    this.tracks = stream.getTracks();

    if (typeof MediaRecorder === "undefined") {
      releaseMicrophone(stream);

      throw new AudioRecorderError(
        "UNSUPPORTED",
        "MediaRecorder is not available.",
      );
    }

    try {
      const mimeType = selectSupportedMimeType();
      this.recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
    } catch {
      releaseMicrophone(stream);

      throw new AudioRecorderError(
        "START_FAILED",
        "Could not initialize the audio recorder.",
      );
    }

    this.recorder.addEventListener(
      "dataavailable",
      this.handleDataAvailable,
    );

    this.recorder.addEventListener(
      "stop",
      this.handleStop,
    );

    this.recorder.addEventListener(
      "error",
      this.handleError,
    );

    for (const track of this.tracks) {
      track.addEventListener("ended", this.handleTrackEnded);
    }
  }

  get state(): RecordingState {
    return this.recorder.state;
  }

  start(): void {
    if (
      this.disposed ||
      this.settled ||
      this.started ||
      this.recorder.state !== "inactive"
    ) {
      throw new AudioRecorderError(
        "INVALID_STATE",
        "The recorder cannot be started.",
      );
    }

    if (this.tracks.some((track) => track.readyState === "ended")) {
      this.dispose();
      throw new AudioRecorderError("MICROPHONE_INTERRUPTED", "The microphone is no longer available.");
    }

    this.chunks = [];
    this.sizeBytes = 0;
    this.startedAt = performance.now();
    this.stoppedAt = null;
    this.started = true;

    try {
      this.recorder.start(1000);
    } catch {
      this.dispose();

      throw new AudioRecorderError(
        "START_FAILED",
        "Could not start audio recording.",
      );
    }
  }

  stop(): Promise<AudioRecording> {
    if (
      this.disposed ||
      this.settled ||
      this.resolveStop ||
      this.recorder.state === "inactive"
    ) {
      return Promise.reject(
        new AudioRecorderError(
          "INVALID_STATE",
          "No active recording can be stopped.",
        ),
      );
    }

    this.stoppedAt = performance.now();

    return new Promise<AudioRecording>((resolve, reject) => {
      this.resolveStop = resolve;
      this.rejectStop = reject;
      this.stopTimeout = setTimeout(() => {
        this.fail(new AudioRecorderError("STOP_TIMEOUT", "The recorder did not finish in time."));
      }, STOP_TIMEOUT_MS);

      try {
        this.recorder.stop();
      } catch {
        this.fail(
          new AudioRecorderError(
            "STOP_FAILED",
            "Could not stop audio recording.",
          ),
        );
      }
    });
  }

  private handleDataAvailable = (event: BlobEvent): void => {
    if (
      !this.disposed &&
      !this.settled &&
      event.data.size > 0
    ) {
      if (this.sizeBytes + event.data.size > MAX_AUDIO_SIZE_BYTES) {
        this.fail(new AudioRecorderError("FILE_TOO_LARGE", "The audio exceeds the maximum size."));
        return;
      }
      this.sizeBytes += event.data.size;
      this.chunks.push(event.data);
    }
  };

  private handleStop = (): void => {
    if (this.disposed || this.settled) {
      return;
    }

    const mimeType =
      this.recorder.mimeType ||
      this.chunks.find((chunk) => chunk.type)?.type ||
      "";

    const blob = new Blob(this.chunks, {
      type: mimeType,
    });

    if (blob.size === 0) {
      this.fail(
        new AudioRecorderError(
          "EMPTY_RECORDING",
          "The recording does not contain audio data.",
        ),
      );

      return;
    }

    let extension: string;

    try {
      extension = getAudioExtension(blob.type);
    } catch {
      this.fail(
        new AudioRecorderError(
          "UNSUPPORTED_FORMAT",
          "The recorded audio format is unsupported.",
        ),
      );

      return;
    }

    const endTime = this.stoppedAt ?? performance.now();
    const startTime = this.startedAt ?? endTime;

    const durationMs = Math.max(
      0,
      Math.round(endTime - startTime),
    );

    const recording: AudioRecording = {
      blob,
      mimeType: blob.type,
      durationMs,
      sizeBytes: blob.size,
      fileName: `recording.${extension}`,
    };

    const resolve = this.resolveStop;

    this.settled = true;
    this.cleanup();

    resolve?.(recording);
    this.options.onStop?.(recording);
  };

  private handleTrackEnded = (): void => {
    this.fail(new AudioRecorderError("MICROPHONE_INTERRUPTED", "The microphone was disconnected."));
  };

  private handleError = (): void => {
    this.fail(
      new AudioRecorderError(
        "RECORDING_FAILED",
        "An error occurred during audio recording.",
      ),
    );
  };

  private fail(error: AudioRecorderError): void {
    if (this.disposed || this.settled) {
      return;
    }

    this.settled = true;

    const reject = this.rejectStop;

    this.cleanup();

    if (this.recorder.state !== "inactive") {
      try {
        this.recorder.stop();
      } catch {
        // The microphone tracks have already been released.
      }
    }

    reject?.(error);
    this.options.onError?.(error);
  }

  private cleanup(): void {
    if (this.stopTimeout !== undefined) {
      clearTimeout(this.stopTimeout);
      this.stopTimeout = undefined;
    }
    for (const track of this.tracks) {
      track.removeEventListener("ended", this.handleTrackEnded);
    }
    this.recorder.removeEventListener(
      "dataavailable",
      this.handleDataAvailable,
    );

    this.recorder.removeEventListener(
      "stop",
      this.handleStop,
    );

    this.recorder.removeEventListener(
      "error",
      this.handleError,
    );

    releaseMicrophone(this.stream);

    this.chunks = [];
    this.resolveStop = undefined;
    this.rejectStop = undefined;
  }

  dispose(): void {
    if (this.disposed || this.settled) {
      return;
    }

    this.disposed = true;

    const reject = this.rejectStop;

    this.cleanup();

    if (this.recorder.state !== "inactive") {
      try {
        this.recorder.stop();
      } catch {
        // The microphone tracks have already been released.
      }
    }

    reject?.(
      new AudioRecorderError(
        "CANCELLED",
        "The recording was cancelled.",
      ),
    );
  }
}
