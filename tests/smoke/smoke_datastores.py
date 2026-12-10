#!/usr/bin/env python3
"""Redis, MongoDB and Qdrant smoke checks for SkillCheck (WP-106).

The datastores publish no host port, so the script works in two modes. It uses
only the Python standard library.

Host mode (default), run from any directory:
    python tests/smoke/smoke_datastores.py
  1. MongoDB: ``docker compose exec mongo mongosh`` authenticates as the
     application user, pings, checks the four validated collections, the
     ``(ownerId, reviewStatus)`` and TTL indexes, that the JSON Schema validator
     rejects an invalid document and that the user cannot read ``admin``.
  2. Starts ``docker compose run --rm datastores-smoke``, which runs this file
     with ``--in-network`` inside the internal Compose network.

In-network mode (``--in-network``, used by the datastores-smoke service):
  3. Redis: raw RESP ``PING`` without AUTH is rejected, ``AUTH`` + ``PING``
     returns ``+PONG`` and ``maxmemory-policy`` is ``allkeys-lru``.
  4. Qdrant: ``GET /healthz`` succeeds, a request without API key is rejected,
     and ``knowledge_v1`` exists with Cosine distance, the configured size and
     keyword payload indexes ``owner_id``, ``visibility``, ``review_status``
     and ``language``.

Secrets come from environment variables and are never printed. Exit code 0
means every check passed.
"""

from __future__ import annotations

import argparse
import json
import os
import socket
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path

# Host mode only: tests/smoke/<this file> -> repository root. Inside the
# datastores-smoke container the file is /smoke/<this file> (no repo root).
_PARENTS = Path(__file__).resolve().parents
REPO_ROOT = _PARENTS[2] if len(_PARENTS) > 2 else _PARENTS[0]
DEFAULT_COMPOSE_FILES = [
    REPO_ROOT / "infra" / "compose.yaml",
    REPO_ROOT / "infra" / "compose.datastores.yaml",
]
DEFAULT_ENV_FILE = REPO_ROOT / "infra" / ".env"
COLLECTION = "knowledge_v1"
PAYLOAD_INDEXES = ("owner_id", "visibility", "review_status", "language")
MONGO_COLLECTIONS = ("documents", "chunks", "ingestion_manifests", "prompt_versions")

# Runs inside the mongo container; credentials are read from the container env.
MONGO_CHECK_JS = r"""
const out = {};
try {
  const u = encodeURIComponent(process.env.MONGO_APP_USERNAME);
  const p = encodeURIComponent(process.env.MONGO_APP_PASSWORD);
  const d = connect(`mongodb://${u}:${p}@127.0.0.1:27017/skillcheck_docs?authSource=skillcheck_docs`);
  out.ping = d.runCommand({ ping: 1 }).ok;
  out.collections = {};
  d.getCollectionInfos().forEach(c => {
    out.collections[c.name] = { validator: !!(c.options.validator && c.options.validator.$jsonSchema) };
  });
  out.indexes = {};
  ["documents", "chunks", "ingestion_manifests"].forEach(n => {
    out.indexes[n] = d.getCollection(n).getIndexes().map(i => ({
      key: i.key, ttl: i.expireAfterSeconds === undefined ? null : i.expireAfterSeconds }));
  });
  try { d.documents.insertOne({ invalid: true }); out.invalidInsert = "accepted"; }
  catch (e) { out.invalidInsert = e.code === 121 ? "rejected" : `error ${e.code}`; }
  try { d.getSiblingDB("admin").getCollectionNames(); out.adminRead = "allowed"; }
  catch (e) { out.adminRead = "denied"; }
} catch (e) { out.error = String(e.message || e); }
print(JSON.stringify(out));
"""


def report(results: list[bool], passed: bool, name: str, detail: str) -> None:
    print(f"{'PASS' if passed else 'FAIL'} {name}: {detail}", flush=True)
    results.append(passed)


# --------------------------------------------------------------------- Redis
def resp_command(*parts: str) -> bytes:
    encoded = [p.encode("utf-8") for p in parts]
    out = [f"*{len(encoded)}\r\n".encode()]
    for item in encoded:
        out.append(f"${len(item)}\r\n".encode() + item + b"\r\n")
    return b"".join(out)


def resp_read(stream) -> object:
    line = stream.readline()
    if not line:
        raise ConnectionError("connection closed")
    kind, payload = line[:1], line[1:].rstrip(b"\r\n").decode("utf-8", "replace")
    if kind in (b"+", b"-", b":"):
        return kind.decode() + payload
    if kind == b"$":
        size = int(payload)
        return None if size < 0 else stream.read(size + 2)[:-2].decode("utf-8", "replace")
    if kind == b"*":
        count = int(payload)
        return [resp_read(stream) for _ in range(max(count, 0))]
    raise ValueError(f"unexpected RESP reply {line!r}")


def check_redis(results: list[bool], host: str, port: int, password: str, timeout: float) -> None:
    try:
        with socket.create_connection((host, port), timeout=timeout) as sock:
            sock.settimeout(timeout)
            stream = sock.makefile("rb")
            sock.sendall(resp_command("PING"))
            reply = resp_read(stream)
            report(results, str(reply).startswith("-NOAUTH"), "redis-auth-required",
                   f"PING without AUTH -> {str(reply).split(' ')[0]}")
            sock.sendall(resp_command("AUTH", password))
            auth = resp_read(stream)
            sock.sendall(resp_command("PING"))
            pong = resp_read(stream)
            report(results, auth == "+OK" and pong == "+PONG", "redis-ping",
                   f"AUTH -> {'+OK' if auth == '+OK' else 'error'}, PING -> {pong}")
            sock.sendall(resp_command("CONFIG", "GET", "maxmemory-policy"))
            policy = resp_read(stream)
            value = policy[1] if isinstance(policy, list) and len(policy) == 2 else policy
            report(results, value == "allkeys-lru", "redis-eviction-policy",
                   f"maxmemory-policy = {value}")
    except (OSError, ValueError, ConnectionError) as exc:
        report(results, False, "redis-ping", f"{host}:{port} failed: {exc}")


# -------------------------------------------------------------------- Qdrant
def http_get(url: str, timeout: float, api_key: str | None = None) -> tuple[int, object]:
    headers = {"Accept": "application/json"}
    if api_key:
        headers["api-key"] = api_key
    request = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            status, body = response.status, response.read().decode("utf-8")
    except urllib.error.HTTPError as exc:
        status, body = exc.code, exc.read().decode("utf-8", "replace")
    try:
        return status, json.loads(body)
    except json.JSONDecodeError:
        return status, body


def check_qdrant(results: list[bool], base: str, api_key: str, dim: int, timeout: float) -> None:
    base = base.rstrip("/")
    try:
        status, _ = http_get(f"{base}/healthz", timeout)
        report(results, status == 200, "qdrant-healthz", f"GET /healthz (no API key) -> HTTP {status}")
        status, _ = http_get(f"{base}/collections", timeout)
        report(results, status in (401, 403), "qdrant-api-key-required",
               f"GET /collections without API key -> HTTP {status}")
        status, body = http_get(f"{base}/collections/{COLLECTION}", timeout, api_key)
    except (OSError, urllib.error.URLError) as exc:
        report(results, False, "qdrant", f"{base} failed: {exc}")
        return
    if status != 200 or not isinstance(body, dict):
        report(results, False, "qdrant-collection", f"GET /collections/{COLLECTION} -> HTTP {status}")
        return
    info = body.get("result", {})
    vectors = info.get("config", {}).get("params", {}).get("vectors", {})
    report(results, vectors.get("distance") == "Cosine" and vectors.get("size") == dim,
           "qdrant-collection",
           f"{COLLECTION} status={info.get('status')} distance={vectors.get('distance')} "
           f"size={vectors.get('size')} (expected Cosine/{dim})")
    schema = info.get("payload_schema", {})
    keyword = sorted(f for f in PAYLOAD_INDEXES if schema.get(f, {}).get("data_type") == "keyword")
    report(results, len(keyword) == len(PAYLOAD_INDEXES), "qdrant-payload-indexes",
           f"keyword indexes {keyword}")


# ------------------------------------------------------------------- MongoDB
def check_mongo(results: list[bool], compose: list[str], timeout: float) -> None:
    cmd = compose + ["exec", "-T", "mongo", "mongosh", "--quiet", "--nodb", "--eval", MONGO_CHECK_JS]
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    except (OSError, subprocess.TimeoutExpired) as exc:
        report(results, False, "mongo-ping", f"docker compose exec failed: {exc}")
        return
    lines = [line for line in proc.stdout.splitlines() if line.startswith("{")]
    if proc.returncode != 0 or not lines:
        detail = (proc.stderr or proc.stdout).strip().splitlines()[-1:] or ["no output"]
        report(results, False, "mongo-ping", f"exit {proc.returncode}: {detail[0]}")
        return
    data = json.loads(lines[-1])
    if "error" in data:
        report(results, False, "mongo-ping", f"app user connection failed: {data['error']}")
        return
    report(results, data.get("ping") == 1, "mongo-ping",
           f"ping as application user on skillcheck_docs -> ok={data.get('ping')}")
    collections = data.get("collections", {})
    validated = sorted(c for c in MONGO_COLLECTIONS if collections.get(c, {}).get("validator"))
    report(results, len(validated) == len(MONGO_COLLECTIONS), "mongo-collections",
           f"collections with $jsonSchema validator: {validated}")
    indexes = data.get("indexes", {})
    owner_review = sorted(n for n in ("documents", "chunks")
                          if any(i["key"] == {"ownerId": 1, "reviewStatus": 1} for i in indexes.get(n, [])))
    ttl = sorted(n for n, idx in indexes.items()
                 if any(i["key"] == {"expiresAt": 1} and i["ttl"] == 0 for i in idx))
    report(results, owner_review == ["chunks", "documents"] and len(ttl) == 3, "mongo-indexes",
           f"(ownerId, reviewStatus) on {owner_review}; TTL expiresAt on {ttl}")
    report(results, data.get("invalidInsert") == "rejected", "mongo-schema-validation",
           f"invalid document insert -> {data.get('invalidInsert')}")
    report(results, data.get("adminRead") == "denied", "mongo-least-privilege",
           f"application user reading admin database -> {data.get('adminRead')}")


def run_in_network_container(results: list[bool], compose: list[str], timeout: float) -> None:
    cmd = compose + ["--profile", "smoke", "run", "--rm", "--no-TTY", "datastores-smoke"]
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    except (OSError, subprocess.TimeoutExpired) as exc:
        report(results, False, "in-network", f"docker compose run failed: {exc}")
        return
    for line in proc.stdout.splitlines():
        if line.startswith(("PASS ", "FAIL ")):
            print(line, flush=True)
            results.append(line.startswith("PASS "))
    if proc.returncode != 0 and not any(not r for r in results):
        detail = proc.stderr.strip().splitlines()[-1:] or ["no output"]
        report(results, False, "in-network", f"datastores-smoke exit {proc.returncode}: {detail[0]}")


def compose_command(files: list[str], env_file: str) -> list[str]:
    cmd = ["docker", "compose"]
    for item in files:
        cmd += ["-f", item]
    return cmd + ["--env-file", env_file]


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--in-network", action="store_true",
                        help="run Redis and Qdrant checks (inside the datastores-smoke container)")
    parser.add_argument("--compose-file", action="append", dest="compose_files",
                        help="Compose file (repeatable); default compose.yaml + compose.datastores.yaml")
    parser.add_argument("--env-file", default=str(DEFAULT_ENV_FILE), help="Compose env file")
    parser.add_argument("--timeout", type=float, default=10.0, help="seconds per network request")
    args = parser.parse_args(argv)

    results: list[bool] = []
    if args.in_network:
        password = os.environ.get("REDIS_PASSWORD", "")
        api_key = os.environ.get("QDRANT_API_KEY", "")
        if not password or not api_key:
            print("FAIL config: REDIS_PASSWORD and QDRANT_API_KEY must be set")
            return 1
        check_redis(results, os.environ.get("REDIS_HOST", "redis"),
                    int(os.environ.get("REDIS_PORT", "6379")), password, args.timeout)
        check_qdrant(results, os.environ.get("QDRANT_URL", "http://qdrant:6333"), api_key,
                     int(os.environ.get("EMBEDDING_DIM", "1536")), args.timeout)
    else:
        files = args.compose_files or [str(p) for p in DEFAULT_COMPOSE_FILES]
        compose = compose_command(files, args.env_file)
        check_mongo(results, compose, timeout=60)
        run_in_network_container(results, compose, timeout=180)
        print("RESULT: PASS" if results and all(results) else "RESULT: FAIL")
    return 0 if results and all(results) else 1


if __name__ == "__main__":
    sys.exit(main())
