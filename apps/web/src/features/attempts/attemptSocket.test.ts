import { expect, it, vi } from "vitest";
import { setTokenGetter } from "../../shared/api/http";
import { connectAttemptSocket } from "./attemptSocket";

it("authenticates by first message, scopes events and stops reconnecting on logout", async () => {
  const sockets: Socket[] = [];
  const id = "a5555555-aaaa-4aaa-aaaa-aaaaaaaaaaaa";
  class Socket {
    static OPEN = 1;
    readyState = 1;
    send = vi.fn();
    onopen?: () => void;
    onmessage?: (event: { data: string }) => void;
    onclose?: () => void;
    close = vi.fn(() => this.onclose?.());
    constructor(public url: URL) { sockets.push(this); }
  }
  vi.useFakeTimers();
  vi.stubGlobal("WebSocket", Socket);
  setTokenGetter(() => "synthetic-token");
  const session = new AbortController();
  const update = vi.fn();
  const stop = connectAttemptSocket(id, update, session.signal);
  try {
    expect(sockets[0].url.pathname).toBe("/ws/attempts");
    expect(sockets[0].url.search).toBe("");
    sockets[0].onopen?.();
    await vi.advanceTimersByTimeAsync(0);
    expect(sockets[0].send).toHaveBeenCalledExactlyOnceWith(JSON.stringify({ type: "auth", token: "synthetic-token" }));

    sockets[0].onmessage?.({ data: JSON.stringify({ attemptId: id, status: "SCORED", progress: 100 }) });
    sockets[0].onmessage?.({ data: JSON.stringify({ attemptId: "unrelated", status: "SCORED", progress: 100 }) });
    expect(update).toHaveBeenCalledTimes(1);

    sockets[0].onclose?.();
    await vi.advanceTimersByTimeAsync(1000);
    expect(sockets).toHaveLength(2);
    session.abort();
    expect(sockets[1].close).toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(31_000);
    expect(sockets).toHaveLength(2);
  } finally {
    stop();
    vi.useRealTimers();
    setTokenGetter(() => null);
  }
});
