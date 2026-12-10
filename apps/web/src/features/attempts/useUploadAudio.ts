import { useMutation } from "@tanstack/react-query";
import { ApiClientError, NetworkError, TimeoutError } from "../../shared/api/http";
import { uploadWithProgress } from "../../shared/api/uploadWithProgress";
import type { AudioRecording } from "../recording/media/audioRecorder";
import { getAttempt, type AttemptStatus } from "./api";

function wait(delay: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const abort = () => { clearTimeout(timer); reject(signal.reason); };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, delay);
    signal.addEventListener("abort", abort, { once: true });
  });
}

function isAmbiguousUpload(error: unknown) {
  return error instanceof NetworkError || error instanceof TimeoutError ||
    error instanceof ApiClientError && (error.status === 409 || error.status >= 500);
}

export function useUploadAudio() {
  return useMutation({
    gcTime: 0,
    meta: { inlineError: true },
    mutationFn: async ({ id, recording, signal, onProgress }: {
      id: string; recording: AudioRecording; signal: AbortSignal; onProgress: (progress: number) => void;
    }) => {
      const payload = new FormData();
      payload.append("file", recording.blob, recording.fileName);
      payload.append("durationMs", String(Math.round(recording.durationMs)));
      for (const delay of [1000, 2000, 4000, null]) {
        signal.throwIfAborted();
        if (!navigator.onLine) throw new NetworkError("Offline");
        try {
          return await uploadWithProgress<{ id: string; status: AttemptStatus }>(
            `/attempts/${encodeURIComponent(id)}/audio`, payload, signal, onProgress,
          );
        } catch (error) {
          if (!isAmbiguousUpload(error) || signal.aborted) throw error;
          if (delay !== null) await wait(delay, signal);
          // Check the owned durable state after a lost response before resending audio.
          const current = await getAttempt(id, signal);
          if (current.status !== "CREATED") return current;
          if (delay === null) throw error;
          onProgress(0);
        }
      }
      throw new NetworkError();
    },
  });
}
