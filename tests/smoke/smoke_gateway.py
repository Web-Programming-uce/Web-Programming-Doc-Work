#!/usr/bin/env python3
"""Gateway, catalog and load-balancer smoke checks for SkillCheck.

The script uses only the Python standard library so it can run in CI and on a
fresh workstation without installing dependencies.

Checks:
1. ``GET /api/v1/challenges`` returns a non-empty catalog array whose items match
   the documented challenge schema.
2. ``GET /api/v1/instance`` returns ``core-a`` or ``core-b``.
3. Repeated instance requests observe both replicas by default. Use
   ``--allow-single`` only for a single-replica component check, never as
   load-balancer acceptance evidence.

Exit code 0 means every enabled check passed. Any failure exits non-zero.
"""

from __future__ import annotations

import argparse
import http.client
import json
import sys
import time
import urllib.error
import urllib.request

CHALLENGE_FIELDS = {
    "id": str,
    "title": str,
    "description": str,
    "language": str,
    "durationSeconds": int,
}
INSTANCE_IDS = {"core-a", "core-b"}


class SmokeFailure(RuntimeError):
    """Raised when an observed response violates the contract."""


def get_json(base_url: str, path: str, timeout: float) -> object:
    url = f"{base_url.rstrip('/')}{path}"
    request = urllib.request.Request(url, headers={"Accept": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            body = response.read().decode("utf-8")
    except urllib.error.HTTPError as exc:
        raise SmokeFailure(f"GET {url} returned HTTP {exc.code}") from exc
    except urllib.error.URLError as exc:
        raise SmokeFailure(f"GET {url} failed: {exc.reason}") from exc
    except (OSError, http.client.HTTPException) as exc:
        raise SmokeFailure(f"GET {url} failed: {exc}") from exc
    try:
        return json.loads(body)
    except json.JSONDecodeError as exc:
        raise SmokeFailure(f"GET {url} returned invalid JSON: {exc}") from exc


def validate_catalog(payload: object) -> int:
    if not isinstance(payload, list) or not payload:
        raise SmokeFailure("catalog response must be a non-empty JSON array")
    for index, item in enumerate(payload):
        if not isinstance(item, dict):
            raise SmokeFailure(f"catalog item {index} must be an object")
        for field, expected_type in CHALLENGE_FIELDS.items():
            if field not in item:
                raise SmokeFailure(f"catalog item {index} is missing '{field}'")
            if type(item[field]) is not expected_type:
                raise SmokeFailure(
                    f"catalog item {index}.{field} must be {expected_type.__name__}"
                )
        if item["language"] != "ES":
            raise SmokeFailure(
                f"catalog item {index}.language must be 'ES', got {item['language']!r}"
            )
        if not 60 <= item["durationSeconds"] <= 90:
            raise SmokeFailure(
                f"catalog item {index}.durationSeconds must be 60-90, "
                f"got {item['durationSeconds']}"
            )
        if item["id"] != item["id"].strip() or not item["id"]:
            raise SmokeFailure(f"catalog item {index}.id must be a non-empty string")
    return len(payload)


def observe_instances(base_url: str, attempts: int, timeout: float) -> list[str]:
    observed: list[str] = []
    for attempt in range(1, attempts + 1):
        payload = get_json(base_url, "/api/v1/instance", timeout)
        if not isinstance(payload, dict) or "instanceId" not in payload:
            raise SmokeFailure("instance response must be an object with instanceId")
        instance_id = payload["instanceId"]
        if instance_id not in INSTANCE_IDS:
            raise SmokeFailure(
                f"instanceId must be one of {sorted(INSTANCE_IDS)}, got {instance_id!r}"
            )
        observed.append(instance_id)
        print(f"instance request {attempt}/{attempts}: {instance_id}")
    return observed


def wait_for_gateway(base_url: str, timeout: float) -> None:
    deadline = time.monotonic() + timeout
    last_error: SmokeFailure | None = None
    while time.monotonic() < deadline:
        try:
            get_json(base_url, "/api/v1/challenges", timeout=min(5.0, timeout))
            return
        except SmokeFailure as exc:
            last_error = exc
            time.sleep(1.0)
    raise SmokeFailure(f"gateway did not become ready: {last_error}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--base-url",
        default="http://127.0.0.1:8081",
        help="Gateway base URL (default: http://127.0.0.1:8081)",
    )
    parser.add_argument(
        "--attempts",
        type=int,
        default=10,
        help="Instance requests used to observe both replicas (default: 10)",
    )
    parser.add_argument(
        "--timeout",
        type=float,
        default=10.0,
        help="Per-request timeout in seconds (default: 10)",
    )
    parser.add_argument(
        "--wait",
        type=float,
        default=0.0,
        help="Seconds to wait for the gateway before the first check (default: 0)",
    )
    parser.add_argument("--expected-catalog-size", type=int)
    parser.add_argument(
        "--allow-single",
        action="store_true",
        help="Allow only one replica; not valid load-balancer acceptance evidence",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    if args.attempts < 1:
        print("--attempts must be at least 1", file=sys.stderr)
        return 2

    try:
        if args.wait > 0:
            wait_for_gateway(args.base_url, args.wait)

        catalog_size = validate_catalog(
            get_json(args.base_url, "/api/v1/challenges", args.timeout)
        )
        if args.expected_catalog_size is not None and catalog_size != args.expected_catalog_size:
            raise SmokeFailure(f"expected {args.expected_catalog_size} catalog items, got {catalog_size}")
        print(f"catalog: {catalog_size} item(s) passed schema validation")

        observed = observe_instances(args.base_url, args.attempts, args.timeout)
        unique = sorted(set(observed))
        if args.allow_single:
            print(f"observed instance IDs: {unique} (single-replica mode)")
        elif set(unique) != INSTANCE_IDS:
            raise SmokeFailure(
                "both core-a and core-b must appear across repeated requests; "
                f"observed {unique}"
            )
        else:
            print(f"observed instance IDs: {unique} (both replicas)")
    except SmokeFailure as exc:
        print(f"SMOKE FAILED: {exc}", file=sys.stderr)
        return 1

    print("SMOKE PASSED")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
