import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { NetworkError } from "../../shared/api/http";
import type { AudioRecording } from "../recording/media/audioRecorder";
import { getAttempt } from "./api";
import { useCreateAttempt } from "./useCreateAttempt";
import { useUploadAudio } from "./useUploadAudio";

export function useRecordingSubmission(challengeId: string) {
  const create = useCreateAttempt();
  const upload = useUploadAudio();
  const queries = useQueryClient();
  const [progress, setProgress] = useState<number | null>(null);
  const current = useRef<{ challengeId: string; blob: Blob; key: string; id?: string } | null>(null);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  async function submit(recording: AudioRecording) {
    if (controller.current) throw new Error("Submission in progress");
    if (!navigator.onLine) throw new NetworkError("Offline");
    const request = new AbortController();
    controller.current = request;
    try {
      if (current.current?.blob !== recording.blob || current.current.challengeId !== challengeId) {
        current.current = { challengeId, blob: recording.blob, key: crypto.randomUUID() };
      }
      const logical = current.current;
      const id = logical.id ?? (await create.mutateAsync({
        challengeId, key: logical.key, signal: request.signal,
      })).id;
      logical.id = id;
      const state = await getAttempt(id, request.signal);
      if (state.status === "CREATED") {
        setProgress(0);
        await upload.mutateAsync({ id, recording, signal: request.signal, onProgress: setProgress });
      }
      request.signal.throwIfAborted();
      void queries.invalidateQueries({ queryKey: ["attempts"] });
      void queries.invalidateQueries({ queryKey: ["dashboard"] });
      current.current = null;
      return id;
    } finally {
      setProgress(null);
      // Mutation variables can contain audio. Release them when the request settles.
      upload.reset();
      create.reset();
      controller.current = null;
    }
  }

  return {
    submit,
    progress,
    cancel: () => {
      current.current = null;
      controller.current?.abort();
    },
  };
}
