#!/usr/bin/env python3
"""Convert the approved image manifest into Compose env-file entries."""

import argparse
import json
import re
from pathlib import Path

IMAGES = {
    "skillcheck-core": "CORE_IMAGE",
    "skillcheck-gateway": "GATEWAY_IMAGE",
    "skillcheck-web": "WEB_IMAGE",
}


def image_entries(manifest: dict, platform: str) -> dict[str, str]:
    commit = manifest["commit"]
    if not re.fullmatch(r"[0-9a-f]{40}", commit):
        raise ValueError("Expected a full commit SHA")
    if manifest["environment"] != "QA" or manifest["platform"] != platform:
        raise ValueError("Expected a QA candidate for this host architecture")

    entries = {}
    namespaces = set()
    for image in manifest["images"]:
        name = image["image"]
        namespace, _, repository = name.rpartition("/")
        if not re.fullmatch(r"docker\.io/[a-z0-9][a-z0-9_-]+", namespace):
            raise ValueError("Expected the Docker Hub publication namespace")
        variable = IMAGES[repository]
        digest = image["digest"]
        if not re.fullmatch(r"sha256:[0-9a-f]{64}", digest):
            raise ValueError(f"Invalid digest for {repository}")
        reference = f"{name}@{digest}"
        if variable in entries or image["reference"] != reference or image["tag"] != f"sha-{commit}":
            raise ValueError(f"Duplicate or inconsistent entry for {repository}")
        entries[variable] = reference
        namespaces.add(namespace)

    if entries.keys() != set(IMAGES.values()) or len(namespaces) != 1:
        raise ValueError("Expected one core, gateway and web digest in one namespace")
    return entries


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("--platform", choices=("linux/amd64", "linux/arm64"), required=True)
    args = parser.parse_args()

    try:
        manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
        entries = image_entries(manifest, args.platform)
    except (OSError, ValueError, TypeError, KeyError) as error:
        parser.exit(1, f"Invalid deployment manifest: {error}\n")

    for variable, reference in entries.items():
        print(f"{variable}={reference}")


if __name__ == "__main__":
    main()
