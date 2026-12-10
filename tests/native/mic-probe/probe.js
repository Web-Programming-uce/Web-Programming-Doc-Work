// SkillCheck WP-107 microphone probe. Plain JavaScript, no dependencies, no network access.
"use strict";

const RECORD_MS = 3000;
const PREFERRED_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

const $ = (id) => document.getElementById(id);
const recordButton = $("record-button");
const refreshButton = $("refresh-button");
const playback = $("playback");
let playbackUrl = null;

function log(message) {
  const item = document.createElement("li");
  item.textContent = `${new Date().toISOString().slice(11, 19)} ${message}`;
  $("log").prepend(item);
}

function setStatus(message) {
  $("status").textContent = message;
  log(message);
}

function showError(message) {
  const box = $("error");
  box.textContent = message;
  box.hidden = false;
  log(`ERROR: ${message}`);
}

function clearError() {
  $("error").hidden = true;
  $("error").textContent = "";
}

/** Maps getUserMedia / MediaRecorder failures to clear messages. */
function describeError(error) {
  switch (error && error.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "Microphone permission denied. Allow it in the system or app settings and try again.";
    case "NotFoundError":
    case "OverconstrainedError":
      return "No microphone found. Connect a microphone and try again.";
    case "NotReadableError":
    case "AbortError":
      return "The microphone is busy or blocked (another app, a call or system privacy settings).";
    default:
      return `Recording error: ${error && error.name ? error.name : "Error"}${error && error.message ? ` - ${error.message}` : ""}`;
  }
}

async function readPermissionState() {
  if (!navigator.permissions || !navigator.permissions.query) {
    $("permission-state").textContent = "unknown (Permissions API not supported)";
    return;
  }
  try {
    const status = await navigator.permissions.query({ name: "microphone" });
    $("permission-state").textContent = status.state;
    status.onchange = () => {
      $("permission-state").textContent = status.state;
      log(`permission changed to ${status.state}`);
    };
  } catch (error) {
    $("permission-state").textContent = "unknown (microphone query not supported)";
  }
}

function pickMimeType() {
  if (typeof MediaRecorder.isTypeSupported !== "function") return "";
  return PREFERRED_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

function stopTracks(stream) {
  if (stream) stream.getTracks().forEach((track) => track.stop());
}

function releasePlayback() {
  if (playbackUrl) {
    playback.removeAttribute("src");
    playback.load();
    URL.revokeObjectURL(playbackUrl);
    playbackUrl = null;
  }
}

function recordOnce(stream) {
  return new Promise((resolve, reject) => {
    const mimeType = pickMimeType();
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks = [];
    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) chunks.push(event.data);
    };
    recorder.onerror = (event) => reject(event.error || new Error("MediaRecorder error"));
    recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" }));
    // A track that ends during recording (call, other app, device unplugged) stops the recorder.
    stream.getAudioTracks().forEach((track) => {
      track.onended = () => {
        log("audio track ended during recording");
        if (recorder.state !== "inactive") recorder.stop();
      };
    });
    recorder.start();
    setStatus(`Recording ${RECORD_MS / 1000} seconds (${recorder.mimeType || "default type"})…`);
    setTimeout(() => {
      if (recorder.state !== "inactive") recorder.stop();
    }, RECORD_MS);
  });
}

async function recordProbe() {
  clearError();
  if (!window.isSecureContext) {
    showError("This page is not a secure context, so the browser blocks the microphone.");
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showError("Unsupported browser: navigator.mediaDevices.getUserMedia is not available.");
    return;
  }
  if (typeof MediaRecorder === "undefined") {
    showError("Unsupported browser: MediaRecorder is not available.");
    return;
  }

  recordButton.disabled = true;
  let stream = null;
  try {
    setStatus("Requesting microphone…");
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const label = stream.getAudioTracks()[0] ? stream.getAudioTracks()[0].label : "";
    log(`microphone granted${label ? ` (${label})` : ""}`);
    const blob = await recordOnce(stream);
    releasePlayback();
    playbackUrl = URL.createObjectURL(blob);
    playback.src = playbackUrl;
    $("playback-info").textContent = `Recorded ${blob.size} bytes, type ${blob.type}.`;
    setStatus(blob.size > 0 ? "Recording finished. Press play to listen." : "Recording finished but it is empty.");
  } catch (error) {
    showError(describeError(error));
    setStatus("Failed.");
  } finally {
    stopTracks(stream);
    recordButton.disabled = false;
    readPermissionState();
  }
}

function init() {
  $("secure-context").textContent = String(window.isSecureContext);
  $("origin").textContent = window.location.origin;
  $("recorder-support").textContent = typeof MediaRecorder === "undefined" ? "not supported" : "supported";
  recordButton.addEventListener("click", recordProbe);
  refreshButton.addEventListener("click", () => {
    readPermissionState();
    log("permission state refreshed");
  });
  // Re-read the state when the user comes back from the system settings.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") readPermissionState();
  });
  window.addEventListener("pagehide", releasePlayback);
  readPermissionState();
  log(`probe loaded, secure context ${window.isSecureContext}`);
}

init();
