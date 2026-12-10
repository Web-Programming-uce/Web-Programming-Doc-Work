
export const SUPPORTED_AUDIO_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/ogg",
  "audio/mp4",
] as const;

export function selectSupportedMimeType(): string | undefined {
  if (
    typeof MediaRecorder === "undefined" ||
    typeof MediaRecorder.isTypeSupported !== "function"
  ) {
    return undefined;
  }

  return SUPPORTED_AUDIO_MIME_TYPES.find((mimeType) =>
    MediaRecorder.isTypeSupported(mimeType),
  );
}

export function getAudioExtension(mimeType: string): string {
  const baseType = mimeType
    .split(";")[0]
    .trim()
    .toLowerCase();

  switch (baseType) {
    case "audio/webm":
      return "webm";

    case "audio/ogg":
      return "ogg";

    case "audio/mp4":
    case "audio/m4a":
    case "audio/x-m4a":
      return "m4a";

    case "audio/wav":
    case "audio/wave":
    case "audio/x-wav":
      return "wav";

    default:
      throw new Error("Unsupported audio MIME type.");
  }
}

export function isSupportedAudioMimeType(
  mimeType: string,
): boolean {
  try {
    getAudioExtension(mimeType);
    return true;
  } catch {
    return false;
  }
}
