#!/usr/bin/env python3
"""Edge smoke checks for SkillCheck (WP-105): Nginx, gateway CORS, request IDs, upload limit and
WebSocket forwarding. Standard library only.

Checks against the local stack (web ingress and gateway):
1. CORS preflight for POST from an allowed origin returns Access-Control-Allow-Origin and allows
   Authorization and Idempotency-Key; an unlisted origin gets no Access-Control-Allow-Origin.
2. X-Request-Id is present on API responses and echoed when the client sends a valid UUID.
3. A 13 MB PUT /api/v1/attempts/x/audio through the web ingress is rejected by Nginx with 413
   (the body is streamed in small chunks, never held in memory).
4. An Upgrade: websocket request to /ws/attempts through the web ingress is not 502 (101 expected).
5. Security headers are present on /, on an API response and on the 413 error.

Configuration: --web-url / WEB_URL (default http://127.0.0.1:8080), --gateway-url / GATEWAY_URL
(default http://127.0.0.1:8081), --origin (default http://127.0.0.1:8080).
Exit code 0 means every check passed.
"""

from __future__ import annotations

import argparse
import base64
import http.client
import os
import select
import socket
import sys
import urllib.parse
import uuid

UPLOAD_BYTES = 13 * 1024 * 1024
CHUNK = b"\0" * 65536
SECURITY_HEADERS = {
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "referrer-policy": "no-referrer",
    "permissions-policy": "microphone=(self)",
}
CSP_DIRECTIVES = ("default-src 'self'", "script-src 'self'", "media-src 'self' blob:",
                  "frame-ancestors 'none'")


class Result:
    def __init__(self) -> None:
        self.passed: list[bool] = []

    def check(self, ok: bool, name: str, detail: str) -> None:
        print(f"{'PASS' if ok else 'FAIL'} {name}: {detail}", flush=True)
        self.passed.append(ok)


def connection(base_url: str, timeout: float) -> http.client.HTTPConnection:
    parsed = urllib.parse.urlsplit(base_url)
    port = parsed.port or (443 if parsed.scheme == "https" else 80)
    cls = http.client.HTTPSConnection if parsed.scheme == "https" else http.client.HTTPConnection
    return cls(parsed.hostname, port, timeout=timeout)


def request(base_url: str, method: str, path: str, headers: dict[str, str], timeout: float):
    conn = connection(base_url, timeout)
    try:
        conn.request(method, path, headers=headers)
        response = conn.getresponse()
        response.read()
        return response.status, {k.lower(): v for k, v in response.getheaders()}
    finally:
        conn.close()


def check_cors(result: Result, gateway: str, origin: str, timeout: float) -> None:
    status, headers = request(gateway, "OPTIONS", "/api/v1/attempts", {
        "Origin": origin,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "authorization,idempotency-key,content-type",
    }, timeout)
    allowed = headers.get("access-control-allow-headers", "").lower()
    result.check(
        status == 200 and headers.get("access-control-allow-origin") == origin
        and "authorization" in allowed and "idempotency-key" in allowed
        and "access-control-allow-credentials" not in headers,
        "cors-preflight-allowed",
        f"HTTP {status}, allow-origin={headers.get('access-control-allow-origin')}, allow-headers={allowed}")

    status, headers = request(gateway, "OPTIONS", "/api/v1/attempts", {
        "Origin": "https://unlisted.example",
        "Access-Control-Request-Method": "POST",
    }, timeout)
    result.check("access-control-allow-origin" not in headers, "cors-preflight-unlisted",
                 f"HTTP {status}, allow-origin={headers.get('access-control-allow-origin')}")


def check_request_id(result: Result, base: str, name: str, timeout: float) -> None:
    status, headers = request(base, "GET", "/api/v1/challenges", {"Accept": "application/json"}, timeout)
    generated = headers.get("x-request-id", "")
    try:
        valid = str(uuid.UUID(generated)) == generated
    except ValueError:
        valid = False
    result.check(status == 200 and valid, f"request-id-generated-{name}",
                 f"HTTP {status}, X-Request-Id={generated or 'missing'}")

    sent = str(uuid.uuid4())
    status, headers = request(base, "GET", "/api/v1/challenges",
                              {"Accept": "application/json", "X-Request-Id": sent}, timeout)
    result.check(headers.get("x-request-id") == sent, f"request-id-echoed-{name}",
                 f"sent {sent}, received {headers.get('x-request-id')}")


def check_security_headers(result: Result, name: str, headers: dict[str, str]) -> None:
    missing = [h for h, value in SECURITY_HEADERS.items() if headers.get(h) != value]
    csp = headers.get("content-security-policy", "")
    missing += [d for d in CSP_DIRECTIVES if d not in csp]
    result.check(not missing, f"security-headers-{name}",
                 "all present" if not missing else f"missing or different: {missing}")


def check_upload_limit(result: Result, web: str, timeout: float) -> None:
    conn = connection(web, timeout)
    try:
        conn.putrequest("PUT", "/api/v1/attempts/x/audio")
        conn.putheader("Content-Type", "application/octet-stream")
        conn.putheader("Content-Length", str(UPLOAD_BYTES))
        conn.endheaders()
        # Nginx answers 413 from Content-Length alone; stream the body only if it waits for it.
        readable, _, _ = select.select([conn.sock], [], [], 3)
        if not readable:
            sent = 0
            try:
                while sent < UPLOAD_BYTES:
                    conn.send(CHUNK[: min(len(CHUNK), UPLOAD_BYTES - sent)])
                    sent += len(CHUNK)
            except (BrokenPipeError, ConnectionResetError):
                pass  # The server may close early after rejecting the body.
        response = conn.getresponse()
        response.read()
        headers = {k.lower(): v for k, v in response.getheaders()}
        result.check(response.status == 413 and headers.get("server", "").startswith("nginx"),
                     "upload-13mb-rejected",
                     f"HTTP {response.status} from server={headers.get('server')}")
        check_security_headers(result, "413", headers)
    except (OSError, http.client.HTTPException) as exc:
        result.check(False, "upload-13mb-rejected", f"request failed: {exc}")
    finally:
        conn.close()


def check_websocket(result: Result, web: str, origin: str, timeout: float) -> None:
    parsed = urllib.parse.urlsplit(web)
    key = base64.b64encode(os.urandom(16)).decode()
    host = parsed.netloc
    handshake = (
        "GET /ws/attempts HTTP/1.1\r\n"
        f"Host: {host}\r\n"
        "Upgrade: websocket\r\nConnection: Upgrade\r\n"
        f"Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n"
        f"Origin: {origin}\r\n\r\n"
    )
    try:
        with socket.create_connection((parsed.hostname, parsed.port or 80), timeout=timeout) as sock:
            sock.sendall(handshake.encode())
            status_line = sock.recv(4096).split(b"\r\n", 1)[0].decode(errors="replace")
    except OSError as exc:
        result.check(False, "websocket-upgrade", f"failed: {exc}")
        return
    parts = status_line.split(" ")
    status = int(parts[1]) if len(parts) > 1 and parts[1].isdigit() else 0
    result.check(status == 101, "websocket-upgrade", f"GET /ws/attempts -> {status_line}")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--web-url", default=os.environ.get("WEB_URL", "http://127.0.0.1:8080"))
    parser.add_argument("--gateway-url", default=os.environ.get("GATEWAY_URL", "http://127.0.0.1:8081"))
    parser.add_argument("--origin", default="http://127.0.0.1:8080", help="allowed browser origin")
    parser.add_argument("--timeout", type=float, default=10.0, help="seconds per request")
    args = parser.parse_args(argv)

    result = Result()
    try:
        check_cors(result, args.gateway_url, args.origin, args.timeout)
        check_request_id(result, args.gateway_url, "gateway", args.timeout)
        check_request_id(result, args.web_url, "web", args.timeout)
        status, headers = request(args.web_url, "GET", "/", {}, args.timeout)
        result.check(status == 200, "web-index", f"GET / -> HTTP {status}")
        check_security_headers(result, "index", headers)
        _, headers = request(args.web_url, "GET", "/api/v1/challenges", {}, args.timeout)
        check_security_headers(result, "api", headers)
    except (OSError, http.client.HTTPException) as exc:
        result.check(False, "connection", str(exc))
    check_upload_limit(result, args.web_url, args.timeout)
    check_websocket(result, args.web_url, args.origin, args.timeout)

    ok = bool(result.passed) and all(result.passed)
    print("RESULT: PASS" if ok else "RESULT: FAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
