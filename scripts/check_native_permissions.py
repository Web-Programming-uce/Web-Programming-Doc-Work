#!/usr/bin/env python3
"""Check the native microphone configuration for Android (Capacitor) and Windows (Tauri).

Standard library only. Exit code 1 when any check fails. Every check is a FAIL because each one
breaks recording or the attempt flow:
  - Android manifest declares android.permission.RECORD_AUDIO.
  - Android manifest declares android.permission.MODIFY_AUDIO_SETTINGS. Capacitor 8.6.3
    (BridgeWebChromeClient.onPermissionRequest) requests it together with RECORD_AUDIO and grants
    the WebView microphone only when both are granted; an undeclared permission is always denied.
  - Android manifest declares android.hardware.microphone with required="false". RECORD_AUDIO
    alone implies a *required* microphone feature, which hides the app from devices without one.
  - Tauri CSP has a media-src directive that allows blob: (playback of recorded audio).
  - Tauri CSP connect-src has a ws:// or wss:// entry (attempt events use the /ws/attempts WebSocket).
"""
from __future__ import annotations

import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "apps/mobile/android/app/src/main/AndroidManifest.xml"
TAURI_CONFIG = ROOT / "apps/desktop/src-tauri/tauri.conf.json"
ANDROID_NS = "{http://schemas.android.com/apk/res/android}"


class Report:
    def __init__(self) -> None:
        self.failed = 0

    def check(self, ok: bool, name: str, detail: str) -> None:
        if ok:
            print(f"PASS {name}: {detail}")
        else:
            self.failed += 1
            print(f"FAIL {name}: {detail}")


def csp_directives(csp: str) -> dict[str, list[str]]:
    directives: dict[str, list[str]] = {}
    for part in csp.split(";"):
        tokens = part.split()
        if tokens:
            directives[tokens[0].lower()] = tokens[1:]
    return directives


def check_android(report: Report) -> None:
    root = ET.parse(MANIFEST).getroot()
    permissions = {element.get(f"{ANDROID_NS}name") for element in root.iter("uses-permission")}
    report.check("android.permission.RECORD_AUDIO" in permissions, "android-record-audio",
                 "RECORD_AUDIO declared" if "android.permission.RECORD_AUDIO" in permissions
                 else f"RECORD_AUDIO missing in {MANIFEST.relative_to(ROOT).as_posix()}")
    report.check("android.permission.MODIFY_AUDIO_SETTINGS" in permissions, "android-modify-audio-settings",
                 "MODIFY_AUDIO_SETTINGS declared" if "android.permission.MODIFY_AUDIO_SETTINGS" in permissions
                 else "MODIFY_AUDIO_SETTINGS missing (Capacitor requests it with RECORD_AUDIO; "
                      "the WebView microphone is denied without it)")
    microphone = [element for element in root.iter("uses-feature")
                  if element.get(f"{ANDROID_NS}name") == "android.hardware.microphone"]
    optional = bool(microphone) and microphone[0].get(f"{ANDROID_NS}required") == "false"
    report.check(optional, "android-microphone-feature",
                 'uses-feature android.hardware.microphone required="false"' if optional
                 else 'uses-feature android.hardware.microphone with required="false" missing')


def check_tauri(report: Report) -> None:
    csp = json.loads(TAURI_CONFIG.read_text(encoding="utf-8"))["app"]["security"]["csp"]
    directives = csp_directives(csp)
    media = directives.get("media-src")
    report.check(media is not None, "tauri-media-src",
                 f"media-src {' '.join(media)}" if media is not None else "media-src missing in the Tauri CSP")
    if media is not None:
        report.check("blob:" in media, "tauri-media-src-blob",
                     "blob: allowed for playback" if "blob:" in media else "media-src does not allow blob:")
    sockets = [source for source in directives.get("connect-src", []) if source.startswith(("ws:", "wss:"))]
    report.check(bool(sockets), "tauri-connect-src-websocket",
                 f"connect-src includes {' '.join(sockets)}" if sockets
                 else "connect-src has no ws:// or wss:// entry for /ws/attempts")


def main() -> int:
    report = Report()
    for path in (MANIFEST, TAURI_CONFIG):
        if not path.is_file():
            print(f"FAIL missing-file: {path.relative_to(ROOT).as_posix()}")
            return 1
    check_android(report)
    check_tauri(report)
    print("RESULT: FAIL" if report.failed else "RESULT: PASS")
    return 1 if report.failed else 0


if __name__ == "__main__":
    sys.exit(main())
