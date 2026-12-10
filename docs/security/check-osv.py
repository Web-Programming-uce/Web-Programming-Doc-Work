"""Apply the configured threshold to OSV-Scanner v2 grouped CVSS scores.

Accepted risks live in ``docs/security/osv-exceptions.json``. Every entry must
name a package, an owner, an approval and an expiry date. Expired entries fail
the build, so a temporary acceptance cannot silently become permanent.
"""
import json
import os
from datetime import date
from pathlib import Path
import sys

THRESHOLDS = {"HIGH": 7.0, "CRITICAL": 9.0}
EXCEPTIONS_FILE = Path(__file__).resolve().parents[2] / "docs" / "security" / "osv-exceptions.json"
REQUIRED_FIELDS = {"id", "package", "reason", "owner", "approved_by", "expires"}


def load_exceptions():
    """Return (active, expired) exception records, validating their shape."""
    if not EXCEPTIONS_FILE.is_file():
        return [], []
    entries = json.loads(EXCEPTIONS_FILE.read_text(encoding="utf-8")).get("exceptions", [])
    today = date.today()
    active, expired = [], []
    for entry in entries:
        missing = REQUIRED_FIELDS - entry.keys()
        if missing:
            sys.exit(f"Exception {entry.get('id', '<unknown>')} is missing: {', '.join(sorted(missing))}")
        try:
            expires = date.fromisoformat(entry["expires"])
        except ValueError:
            sys.exit(f"Exception {entry['id']} has an invalid expiry: {entry['expires']}")
        (active if expires >= today else expired).append(entry)
    return active, expired


def matches(entry, package_name, identifiers):
    """A record covers a finding when both the package and an advisory id match."""
    if entry["package"] not in (package_name, "*"):
        return False
    known = {entry["id"], *(entry.get("aliases") or [])}
    return bool(known & identifiers)


def main():
    threshold = THRESHOLDS[os.environ.get("SECURITY_FAIL_ON", "HIGH")]
    report = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    scan_status = int(sys.argv[2])
    active, expired = load_exceptions()

    groups = []
    for result in report["results"] or []:
        for package in result["packages"]:
            groups.extend((package["package"]["name"], group) for group in package.get("groups", []))
            if package.get("vulnerabilities") and not package.get("groups"):
                sys.exit("Missing severity groups for reported vulnerabilities")
    if scan_status and not groups:
        sys.exit("Scanner failed without classified findings")

    blocking, waived = [], []
    for name, group in groups:
        score = group.get("max_severity")
        if score and float(score) < threshold:
            continue
        identifiers = set(group.get("ids", [])) | set(group.get("aliases", []))
        entry = next((item for item in active if matches(item, name, identifiers)), None)
        if entry is None:
            blocking.extend(group.get("ids", []))
        else:
            waived.append((name, entry))

    if expired:
        for entry in expired:
            print(f"Expired exception: {entry['id']} for {entry['package']} (expired {entry['expires']})")
        sys.exit("Expired exceptions must be renewed, remediated or removed")

    for name, entry in waived:
        print(f"Accepted risk {entry['id']} ({name}): {entry['reason']} [expires {entry['expires']}]")

    used = {id(entry) for _, entry in waived}
    for entry in active:
        if id(entry) not in used:
            print(f"Warning: exception {entry['id']} for {entry['package']} matched no finding; remove it")

    if blocking:
        sys.exit("Review required: " + ", ".join(sorted(set(blocking))))
    print(f"Reviewed {len(groups)} OSV groups against CVSS {threshold:g}; {len(waived)} accepted risk(s)")


if __name__ == "__main__":
    main()
