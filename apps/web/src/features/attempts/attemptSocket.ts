import { getSessionToken } from "../../shared/api/http";
import { attemptStatuses, isAttemptId, type AttemptStatus } from "./api";

export function parseAttemptEvent(message: unknown, id: string) {
  if (typeof message !== "string") return null;
  try {
    const event = JSON.parse(message);
    return isAttemptId(event?.attemptId) && event.attemptId === id &&
      attemptStatuses.includes(event.status) && Number.isFinite(event.progress) &&
      event.progress >= 0 && event.progress <= 100 ? event as { status: AttemptStatus; progress: number } : null;
  } catch {
    return null;
  }
}

export function connectAttemptSocket(id: string, onStatus: () => void, session?: AbortSignal) {
  const endpoint = new URL("/ws/attempts", import.meta.env.VITE_API_BASE_URL || window.location.origin);
  endpoint.protocol = location.protocol === "https:" || endpoint.protocol === "https:" ? "wss:" : "ws:";
  let socket: WebSocket | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let delay = 1000;
  let stopped = false;

  function stop() {
    stopped = true;
    clearTimeout(timer);
    socket?.close();
  }

  function connect() {
    if (stopped || session?.aborted) return;
    try {
      socket = new WebSocket(endpoint);
    } catch {
      reconnect();
      return;
    }
    const connection = socket;
    connection.onopen = () => {
      void getSessionToken().then((token) => {
        if (stopped || connection.readyState !== WebSocket.OPEN) return;
        if (!token) connection.close();
        else connection.send(JSON.stringify({ type: "auth", token }));
      }).catch(() => connection.close());
    };
    connection.onmessage = ({ data }) => {
      if (stopped || !parseAttemptEvent(data, id)) return;
      delay = 1000;
      onStatus();
    };
    connection.onclose = reconnect;
    connection.onerror = () => connection.close();
  }

  function reconnect() {
    if (stopped || session?.aborted) return;
    timer = setTimeout(connect, delay);
    delay = Math.min(delay * 2, 30_000);
  }

  session?.addEventListener("abort", stop, { once: true });
  connect();
  return () => {
    session?.removeEventListener("abort", stop);
    stop();
  };
}
