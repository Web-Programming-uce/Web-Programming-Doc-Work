# WP-100 recording implementation and evidence

## Scope

Consent before microphone access, native MediaRecorder capture, monotonic timer,
local preview, short-recording confirmation, discard and route-exit protection.
The challenge target is distinct from the 180-second upload ceiling. Capture
requests stop at the ceiling; delayed browser events can exceed it and final
validation rejects the result. Audio stays in memory. WP-101 owns authorization;
WP-102 owns upload and evaluation. No upload success is simulated.

## Verified on December 10, 2026 (local Windows development)

- 201 automated tests passed, ESLint and TypeScript passed, Vite production build passed before capture hardening.
- Docker web image built successfully (`skillcheck-web:wp100`, image ID `432eb0439e69`). This is build evidence, not a running-container test.
- Browser screenshot showed a real challenge, review of a 6.6-second recording and short-recording warning; a later screenshot showed the discard dialog. Audible voice quality was not verified.

## Hardening and pending verification

The capture hardening rejects chunks above the shared 10 MiB limit, handles
track-ended events, and times out a missing stop event after five seconds.
Run the full automated suite and Docker build again after applying this change.
The 10 MiB value must agree with the backend's service limit. The browser can
buffer data before delivering a chunk; this is not a hard platform memory cap.
Track-ended handling does not detect every OS interruption or telephone call.

Pending: physical voice playback, permission denial and retry, Android and
Windows WebView recording, keyboard and screen-reader checks, backgrounding,
and deployed-container smoke test. Actual upload and role enforcement depend
on WP-102 and WP-101 respectively. Do not mark unverified cases as passed.

## Final automated verification - 2026-12-10

- ESLint and TypeScript: PASS.
- Vitest: 206/206 tests passed across 16 test files.
- Production build: PASS.
- Repository baseline: 44 required files checked.
- Native permission configuration: PASS.
- Docker build: 22/22 steps completed successfully.
- Docker image: skillcheck-web:wp100.
- Image identifier: 77b08ec2516c.

Physical microphone audio quality and Android/Windows recording QA remain pending.
Authentication and backend submission depend on WP-101 and WP-102 respectively.
