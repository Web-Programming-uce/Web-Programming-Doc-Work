#!/usr/bin/env python3
"""Keycloak discovery and JWKS smoke checks for SkillCheck (WP-104).

The script uses only the Python standard library so it runs with ``python`` on
Windows and ``python3`` on Linux without installing dependencies.

Checks:
1. ``GET /realms/skillcheck/.well-known/openid-configuration`` returns JSON.
2. The discovery ``issuer`` equals ``<base>/realms/skillcheck``.
3. ``GET <jwks_uri>`` returns a key set.
4. The key set contains at least one RSA key with ``alg == "RS256"`` and
   ``use == "sig"``.

Configuration:
- ``KEYCLOAK_BASE_URL`` (default ``http://127.0.0.1:8180``)
- ``--timeout`` seconds per request (default 10)

Exit code 0 means every check passed. Any failure exits non-zero.
"""

from __future__ import annotations

import argparse
import http.client
import json
import os
import sys
import urllib.error
import urllib.request

REALM = "skillcheck"
DEFAULT_BASE_URL = "http://127.0.0.1:8180"


class SmokeFailure(RuntimeError):
    """Raised when an observed response violates the contract."""


def get_json(url: str, timeout: float) -> object:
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


def report(passed: bool, name: str, detail: str) -> bool:
    print(f"{'PASS' if passed else 'FAIL'} {name}: {detail}")
    return passed


def run(base_url: str, timeout: float) -> bool:
    base_url = base_url.rstrip("/")
    expected_issuer = f"{base_url}/realms/{REALM}"
    discovery_url = f"{expected_issuer}/.well-known/openid-configuration"

    try:
        discovery = get_json(discovery_url, timeout)
    except SmokeFailure as exc:
        return report(False, "discovery", str(exc))
    if not isinstance(discovery, dict):
        return report(False, "discovery", "response is not a JSON object")
    report(True, "discovery", f"GET {discovery_url}")

    issuer = discovery.get("issuer")
    issuer_ok = report(
        issuer == expected_issuer,
        "issuer",
        f"expected {expected_issuer!r}, got {issuer!r}",
    )

    jwks_uri = discovery.get("jwks_uri")
    if not isinstance(jwks_uri, str) or not jwks_uri:
        report(False, "jwks", "discovery document has no jwks_uri")
        return False
    try:
        jwks = get_json(jwks_uri, timeout)
    except SmokeFailure as exc:
        report(False, "jwks", str(exc))
        return False
    keys = jwks.get("keys") if isinstance(jwks, dict) else None
    if not isinstance(keys, list):
        report(False, "jwks", "response has no 'keys' array")
        return False
    report(True, "jwks", f"GET {jwks_uri} returned {len(keys)} key(s)")

    signing_keys = [
        key
        for key in keys
        if isinstance(key, dict)
        and key.get("kty") == "RSA"
        and key.get("alg") == "RS256"
        and key.get("use") == "sig"
    ]
    key_ok = report(
        bool(signing_keys),
        "rs256-signing-key",
        f"{len(signing_keys)} key(s) with kty=RSA, alg=RS256, use=sig",
    )
    return issuer_ok and key_ok


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "--base-url",
        default=os.environ.get("KEYCLOAK_BASE_URL", DEFAULT_BASE_URL),
        help="Keycloak public base URL (env KEYCLOAK_BASE_URL)",
    )
    parser.add_argument(
        "--timeout", type=float, default=10.0, help="seconds per request"
    )
    args = parser.parse_args(argv)

    ok = run(args.base_url, args.timeout)
    print("RESULT: PASS" if ok else "RESULT: FAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
