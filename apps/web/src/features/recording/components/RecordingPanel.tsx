import { Badge, Button, Card, Modal, TimerDisplay } from "@skillcheck/ui";
import { useEffect, useRef, useState } from "react";
import { useBlocker, useBeforeUnload } from "react-router-dom";
import type { Challenge } from "../../challenges/api";
import { useAudioRecorder, type AudioRecorderState } from "../hooks/useAudioRecorder";
import { useAudioPreview } from "../hooks/useAudioPreview";
import type { AudioRecording } from "../media/audioRecorder";
import { validateRecording, type RecordingValidationError } from "../validation/recordingValidation";
import { ConsentForm } from "./ConsentForm";

const stateLabels: Record<AudioRecorderState, string> = {
  idle: "Micrófono no habilitado",
  requesting: "Solicitando permiso",
  ready: "Micrófono listo",
  recording: "Grabando",
  stopping: "Finalizando grabación",
  review: "Grabación lista para revisar",
  error: "Error de grabación",
};

const validationMessages: Record<RecordingValidationError, string> = {
  EMPTY_AUDIO: "La grabación está vacía.",
  FILE_TOO_LARGE: "El audio supera los 10 MB.",
  DURATION_TOO_SHORT: "La grabación debe durar al menos 1 segundo.",
  DURATION_TOO_LONG: "La grabación no puede superar los 180 segundos.",
  INVALID_DURATION: "La duración de la grabación no es válida.",
  UNSUPPORTED_FORMAT: "El formato del audio no es compatible.",
};

export const SHORT_RECORDING_WARNING = "Tu grabación durará menos de 60 s y reducirá tu puntaje de duración";

export interface RecordingPanelProps {
  challenge: Challenge;
  onSubmit?: (recording: AudioRecording) => void | Promise<void | string>;
  onSubmitted?: (id: string) => void;
  progress?: number | null;
  onCancelSubmission?: () => void;
}

export function RecordingPanel({ challenge, onSubmit, onSubmitted, progress, onCancelSubmission }: RecordingPanelProps) {
  const capture = useAudioRecorder(challenge.durationSeconds);
  const [consent, setConsent] = useState(false);
  const [dialog, setDialog] = useState<"redo" | "short" | null>(null);
  const [submissionMessage, setSubmissionMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const stopRef = useRef<HTMLButtonElement>(null);
  const sendRef = useRef<HTMLButtonElement>(null);
  const previousState = useRef(capture.state);
  const previewUrl = useAudioPreview(capture.recording?.blob ?? null);
  const validation = capture.recording ? validateRecording(capture.recording) : null;
  const dirty = !submitted && (capture.state === "requesting" || capture.state === "ready" || capture.state === "recording" || capture.state === "stopping" || capture.state === "review");
  const blocker = useBlocker(dirty);

  useEffect(() => {
    if (submittedId) onSubmitted?.(submittedId);
  }, [submittedId, onSubmitted]);

  useBeforeUnload((event) => {
    if (dirty) {
      event.preventDefault();
      event.returnValue = "";
    }
  });

  useEffect(() => {
    if (previousState.current !== capture.state) {
      if (capture.state === "recording") stopRef.current?.focus();
      if (capture.state === "review") sendRef.current?.focus();
      previousState.current = capture.state;
    }
  }, [capture.state]);

  function discard() {
    onCancelSubmission?.();
    capture.reset();
    setDialog(null);
    setSubmissionMessage("");
    setSubmitted(false);
  }

  function changeConsent(value: boolean) {
    setConsent(value);
    if (!value) discard();
  }

  async function submitRecording(confirmedShort = false) {
    const recording = capture.recording;
    if (!consent || !recording || capture.state !== "review" || submittingRef.current || submitted) return;
    const result = validateRecording(recording);
    if (!result.valid) return;
    if (result.requiresConfirmation && !confirmedShort) {
      setDialog("short");
      return;
    }
    setDialog(null);
    if (!onSubmit) {
      setSubmissionMessage("El audio está listo. El envío al servidor todavía no está conectado.");
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setSubmissionMessage("");
    try {
      const id = await onSubmit(recording);
      if (typeof id === "string") setSubmittedId(id);
      setSubmitted(true);
      setSubmissionMessage("Grabación entregada al servicio de envío.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setSubmissionMessage(navigator.onLine ? "No pudimos enviar la grabación. Puedes reintentar." : "Sin conexión");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <Card className="recording-panel">
      <h2>Practica tu respuesta</h2>
      <ConsentForm
        busy={capture.isRequesting}
        locked={submitting}
        canRequest={!submitting && (capture.state === "idle" || capture.state === "error")}
        onConsentChange={changeConsent}
        onRequest={() => capture.requestPermission(consent)}
      />
      <div className="recording-status" role="status">
        <Badge variant={capture.state === "error" ? "error" : capture.state === "recording" ? "info" : capture.state === "ready" || capture.state === "review" ? "success" : "neutral"}>
          {stateLabels[capture.state]}
        </Badge>
      </div>
      <div className="recording-clock">
        <TimerDisplay seconds={capture.timer.remainingSeconds} label="Tiempo restante" />
        <p className="recording-clock-label">Tiempo restante · Objetivo: {challenge.durationSeconds} s</p>
      </div>
      <p role="status" className="recording-milestone">
        {capture.timer.isTargetReached ? "Tiempo objetivo alcanzado." : ""}
      </p>
      {capture.error && (
        <div role="alert" className="recording-error">
          <p>{capture.error.name === "MicrophoneError" ? "No pudimos acceder al micrófono" : "No pudimos completar la grabación"}</p>
          <p>{capture.error.code === "FILE_TOO_LARGE" ? "El audio supera los 10 MB. Graba una respuesta más corta." : capture.error.code === "MICROPHONE_INTERRUPTED" ? "El micrófono se desconectó. Conéctalo y vuelve a intentarlo." : capture.error.code === "STOP_TIMEOUT" ? "No se pudo finalizar el audio. Vuelve a intentarlo." : "Comprueba los permisos del navegador o del sistema y vuelve a intentarlo."}</p>
        </div>
      )}
      <div className="recording-actions">
        {capture.state === "ready" && <Button size="lg" onClick={() => capture.startRecording(consent)} disabled={!consent}>Comenzar a grabar</Button>}
        {capture.state === "recording" && <Button ref={stopRef} size="lg" variant="danger" onClick={() => void capture.stopRecording()}>Detener grabación</Button>}
        {capture.state === "stopping" && <Button size="lg" loading disabled>Finalizando grabación</Button>}
      </div>
      {capture.recording && capture.state === "review" && (
        <section className="recording-review" aria-label="Revisión de audio">
          <h3>Escucha tu grabación</h3>
          {previewUrl && <audio controls preload="metadata" src={previewUrl} aria-label="Reproducir grabación" />}
          <p>Duración: {(capture.recording.durationMs / 1000).toFixed(1)} s · Tamaño: {capture.recording.blob.size < 1024 ? `${capture.recording.blob.size} B` : capture.recording.blob.size < 1024 * 1024 ? `${(capture.recording.blob.size / 1024).toFixed(1)} KB` : `${(capture.recording.blob.size / 1024 / 1024).toFixed(2)} MB`}</p>
          {validation && !validation.valid && <div role="alert">{validation.errors.map((error) => <p key={error}>{validationMessages[error]}</p>)}</div>}
          {validation?.requiresConfirmation && <p className="recording-warning"><span aria-hidden="true">⚠ </span>{SHORT_RECORDING_WARNING}</p>}
          <div className="recording-actions">
            <Button variant="secondary" size="lg" disabled={submitting} onClick={() => setDialog("redo")}>Repetir</Button>
            <Button ref={sendRef} size="lg" disabled={!consent || !validation?.valid || submitting || submitted} loading={submitting} onClick={() => void submitRecording()}>Enviar grabación</Button>
          </div>
          {progress != null && <progress aria-label="Progreso de envío" max={100} value={progress} />}
          {submitting && onCancelSubmission && <Button variant="secondary" onClick={discard}>Cancelar envío</Button>}
          <p role="status">{submissionMessage}</p>
        </section>
      )}
      <Modal open={dialog === "redo"} onOpenChange={(open) => { if (!open) setDialog(null); }} title="¿Descartar grabación?" closeLabel={null}>
        <p>La grabación actual se eliminará de la memoria.</p>
        <div className="recording-actions"><Button variant="secondary" onClick={() => setDialog(null)}>Cancelar</Button><Button variant="danger" onClick={discard}>Descartar y repetir</Button></div>
      </Modal>
      <Modal open={dialog === "short"} onOpenChange={(open) => { if (!open) setDialog(null); }} title="Grabación corta" closeLabel={null}>
        <p>{SHORT_RECORDING_WARNING}</p>
        <div className="recording-actions"><Button variant="secondary" onClick={() => setDialog(null)}>Cancelar</Button><Button onClick={() => void submitRecording(true)}>Confirmar envío</Button></div>
      </Modal>
      <Modal open={blocker.state === "blocked"} onOpenChange={(open) => { if (!open && blocker.state === "blocked") blocker.reset(); }} title="¿Salir de la grabación?" closeLabel={null}>
        <p>Se descartará el audio que no se haya enviado.</p>
        <div className="recording-actions"><Button variant="secondary" onClick={() => { if (blocker.state === "blocked") blocker.reset(); }}>Continuar practicando</Button><Button variant="danger" onClick={() => { discard(); if (blocker.state === "blocked") blocker.proceed(); }}>Descartar y salir</Button></div>
      </Modal>
    </Card>
  );
}
