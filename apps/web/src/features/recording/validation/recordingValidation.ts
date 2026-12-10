
import type {
  AudioRecording,
} from "../media/audioRecorder";

import {
  isSupportedAudioMimeType,
} from "../media/audioFormat";

import {
  MAX_RECORDING_DURATION_MS,
} from "../hooks/useRecordingTimer";

export const MIN_RECORDING_DURATION_MS = 1000;

export const SHORT_RECORDING_THRESHOLD_MS = 60_000;

import { MAX_AUDIO_SIZE_BYTES } from "../media/recordingLimits";
export { MAX_AUDIO_SIZE_BYTES } from "../media/recordingLimits";

export type RecordingValidationError =
  | "EMPTY_AUDIO"
  | "FILE_TOO_LARGE"
  | "DURATION_TOO_SHORT"
  | "DURATION_TOO_LONG"
  | "INVALID_DURATION"
  | "UNSUPPORTED_FORMAT";

export type RecordingValidationResult =
  | {
      valid: true;
      requiresConfirmation: boolean;
      errors: [];
    }
  | {
      valid: false;
      requiresConfirmation: false;
      errors: RecordingValidationError[];
    };

export function validateRecording(
  recording: AudioRecording,
): RecordingValidationResult {
  const errors: RecordingValidationError[] = [];

  const {
    blob,
    durationMs,
  } = recording;

  if (blob.size === 0) {
    errors.push("EMPTY_AUDIO");
  }

  if (blob.size > MAX_AUDIO_SIZE_BYTES) {
    errors.push("FILE_TOO_LARGE");
  }

  if (!Number.isSafeInteger(durationMs)) {
    errors.push("INVALID_DURATION");
  } else if (
    durationMs < MIN_RECORDING_DURATION_MS
  ) {
    errors.push("DURATION_TOO_SHORT");
  } else if (
    durationMs > MAX_RECORDING_DURATION_MS
  ) {
    errors.push("DURATION_TOO_LONG");
  }

  if (!isSupportedAudioMimeType(blob.type)) {
    errors.push("UNSUPPORTED_FORMAT");
  }

  if (errors.length > 0) {
    return {
      valid: false,
      requiresConfirmation: false,
      errors,
    };
  }

  return {
    valid: true,
    requiresConfirmation:
      durationMs < SHORT_RECORDING_THRESHOLD_MS,
    errors: [],
  };
}
