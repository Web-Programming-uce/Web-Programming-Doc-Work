
export type MicrophoneErrorCode =
  | "INSECURE_CONTEXT"
  | "UNSUPPORTED"
  | "PERMISSION_DENIED"
  | "DEVICE_NOT_FOUND"
  | "DEVICE_UNAVAILABLE"
  | "REQUEST_ABORTED"
  | "UNKNOWN";

export class MicrophoneError extends Error {
  readonly code: MicrophoneErrorCode;

  constructor(code: MicrophoneErrorCode, message: string) {
    super(message);
    this.name = "MicrophoneError";
    this.code = code;
  }
}

export function normalizeMicrophoneError(
  error: unknown,
): MicrophoneError {
  if (error instanceof MicrophoneError) {
    return error;
  }

  const name =
  typeof error === "object" &&
  error !== null &&
  "name" in error &&
  typeof error.name === "string"
    ? error.name
    : "";

  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
    case "SecurityError":
      return new MicrophoneError(
        "PERMISSION_DENIED",
        "Microphone permission was denied.",
      );

    case "NotFoundError":
    case "DevicesNotFoundError":
      return new MicrophoneError(
        "DEVICE_NOT_FOUND",
        "No microphone was found.",
      );

    case "NotReadableError":
    case "TrackStartError":
      return new MicrophoneError(
        "DEVICE_UNAVAILABLE",
        "The microphone is unavailable.",
      );

    case "AbortError":
      return new MicrophoneError(
        "REQUEST_ABORTED",
        "The microphone request was interrupted.",
      );

    default:
      return new MicrophoneError(
        "UNKNOWN",
        "An unexpected microphone error occurred.",
      );
  }
}

export function assertMicrophoneSupport(): void {
  if (!window.isSecureContext) {
    throw new MicrophoneError(
      "INSECURE_CONTEXT",
      "Microphone access requires a secure context.",
    );
  }

  if (
    typeof navigator.mediaDevices?.getUserMedia !== "function" ||
    typeof MediaRecorder === "undefined"
  ) {
    throw new MicrophoneError(
      "UNSUPPORTED",
      "Audio recording is not supported.",
    );
  }
}

export async function requestMicrophone(): Promise<MediaStream> {
  assertMicrophoneSupport();

  try {
    // getUserMedia is the source of truth for microphone access.
    // Permissions API results can be unreliable in native WebViews.
    return await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: false,
    });
  } catch (error) {
    throw normalizeMicrophoneError(error);
  }
}

export function releaseMicrophone(
  stream: MediaStream | null | undefined,
): void {
  stream?.getTracks().forEach((track) => {
    track.stop();
  });
}
