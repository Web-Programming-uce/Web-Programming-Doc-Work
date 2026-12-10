# Audio attempt flow

- **Jira:** WP-108 · **Author:** Jostin Lemache (Architect, week 3)
- **Related decisions:** [ADR-0006](../decisions/ADR-0006-data-and-ai.md), [ADR-0007](../decisions/ADR-0007-networking.md) (PROPOSED)
- **Master:** [Section 7.1 Speech evaluation pipeline and 13.2 S3-06, S3-12, S3-13](../requirements/SkillCheck_Master_Specification.md)
- **Contract sources:** [Core API README](../../apps/api/core/README.md), [OpenAPI](../api/openapi.json)

State labels: `IMPLEMENTADO` = present on `develop` (path given) · `PLANIFICADO` = in the Master or a Jira task, not in the code yet · `PROPUESTO` = proposal that still needs team ratification.

## 1. Current state

| Step | State | Evidence |
| --- | --- | --- |
| Microphone capture in Android and Windows shells (probe page) | `IMPLEMENTADO` (manual evidence) | [native-mic-test.md](../sprint-3/native-mic-test.md); WP-107 |
| Capture and upload screens in the product SPA | `PLANIFICADO` | WP-102 (`apps/web/src` has the catalog only) |
| `POST /api/v1/attempts`, `PUT /api/v1/attempts/{id}/audio`, `GET /api/v1/attempts/{id}` | `IMPLEMENTADO` | `core/attempt/adapter/in/web/AttemptController.java`; WP-96 |
| Asynchronous evaluation and status transitions | `IMPLEMENTADO` (synthetic STT, rule-based clarity) | `core/evaluation/application/EvaluationService.java`; WP-97 |
| WebSocket `/ws/attempts` through Nginx web → gateway → Nginx LB → Core | `IMPLEMENTADO` (configuration and tests) | `infra/nginx/*.conf`, `apps/api/gateway/src/main/resources/application.yml`, `GatewayWebSocketTest`; WP-98, WP-105 |
| Cross-replica status delivery | `PLANIFICADO` (follow-up, not Sprint 3) | `apps/api/core/README.md` "Two-replica limitation" |

## 2. Request path

Every client request follows the same path in local Docker Compose:

```text
client → Nginx web (web.conf, :8080) → Spring Cloud Gateway → Nginx load balancer (load-balancer.conf)
       → core-a or core-b (round robin) → PostgreSQL + shared volume /data/audio
```

Both replicas mount the same Docker volume `audio-data` at `/data/audio`, so the replica that evaluates an attempt can read audio that the other replica stored. Because of round robin, the create, upload, evaluation and poll requests can land on different replicas.

## 3. Happy path (sequence)

```mermaid
sequenceDiagram
    autonumber
    actor U as Learner
    participant C as Client (Web / Capacitor / Tauri)
    participant NW as Nginx web
    participant GW as Gateway
    participant LB as Nginx LB
    participant CA as core-a
    participant CB as core-b
    participant DB as PostgreSQL
    participant V as /data/audio volume

    U->>C: Record 60 to 90 s answer
    C->>NW: POST /api/v1/attempts (Idempotency-Key UUID, JWT)
    NW->>GW: forward
    GW->>LB: forward
    LB->>CA: round robin
    CA->>DB: insert attempt CREATED
    CA-->>C: 201 Created (attemptId)
    C->>NW: PUT /api/v1/attempts/{id}/audio (multipart file, durationMs)
    NW->>GW: forward (max 12 MB)
    GW->>LB: forward
    LB->>CB: round robin
    CB->>CB: check owner, CREATED state, 10 MB, duration, audio signature
    CB->>V: store audio object
    CB->>DB: status UPLOADED
    CB-->>C: 202 Accepted
    Note over CB: after commit: AttemptAudioUploadedEvent
    CB->>DB: PROCESSING
    CB->>V: read audio (SpeechToTextPort)
    CB->>DB: SCORED + score row, or REVIEW_REQUIRED, or FAILED
    Note over CB: AttemptStatusChangedEvent is in memory on core-b
    alt WebSocket session is on core-b
        CB-->>C: /ws/attempts frame (attemptId, status, progress)
    else Session on core-a or no socket
        loop every 2 s while UPLOADED or PROCESSING
            C->>NW: GET /api/v1/attempts/{id}
            NW->>GW: forward
            GW->>LB: forward
            LB->>CA: round robin
            CA->>DB: read status
            CA-->>C: 200 OK (status)
        end
    end
```

Status values: `CREATED → UPLOADED → PROCESSING → SCORED | REVIEW_REQUIRED | FAILED` (`core/attempt/domain/AttemptStatus.java`). The evaluation runs on the replica that received the upload, because the event is published in-process.

## 4. Failure paths

| Case | Where it is detected | Result | Client action |
| --- | --- | --- | --- |
| Network error on create | Client | Response lost | Retry `POST` with the **same** `Idempotency-Key`. Core returns `200` with the original attempt (per-user key replay). A new attempt needs a new key. |
| Network error on upload | Client | Unknown if the upload committed | Poll `GET /api/v1/attempts/{id}`. If still `CREATED`, upload again. Upload accepts `CREATED` only, so a replay after success returns `400` (Master §13.2 S3-06). |
| Missing or invalid `Idempotency-Key` | `AttemptController` | `400` "Idempotency-Key must be a valid UUID." | Generate a UUID key. |
| File larger than 12 MB | Nginx web and Nginx LB (`client_max_body_size 12m`) | `413` from Nginx; request never reaches Core | Show size error. |
| File between 10 MB and 12 MB | Core (`multipart.max-file-size: 10MB` and service check) | `413` "The uploaded file is too large." or `400` "The audio file must be 10 MB or smaller." | Show size error. |
| Unknown audio signature or `Content-Type` mismatch | `AudioFormat.detect` in `AttemptService` (WebM, Ogg, WAV, MP4/M4A) | `400` "Unsupported audio format." / "The declared Content-Type does not match the audio format." | Re-record with a supported format. |
| `durationMs` outside 1000–180000 | `AttemptService` | `400` | Re-record. |
| Microphone permission denied | Client (`getUserMedia` rejected) | No request is sent | Show the permission message; see cases A2, W2, W3 in [native-mic-test.md](../sprint-3/native-mic-test.md). |
| Empty transcript, fewer than 20 words or confidence below 0.6 | `EvaluationService` | `REVIEW_REQUIRED`, no score row | Show "needs review", no score. |
| STT or clarity adapter throws | `EvaluationService` | `FAILED`, never a partial score | Offer a new attempt. |
| WebSocket token missing, invalid or not sent within 5 s | `AttemptStatusWebSocketHandler` | Socket closed with code `4401` | Refresh the token or fall back to polling. |

```mermaid
flowchart TD
    R["Record audio"] -->|"permission denied"| P["Show permission message<br/>no request"]
    R --> C["POST /api/v1/attempts"]
    C -->|"network error"| C2["Retry with same Idempotency-Key<br/>200 original attempt"]
    C2 --> U
    C -->|"201"| U["PUT /api/v1/attempts/{id}/audio"]
    U -->|"over 12 MB"| E413["413 from Nginx"]
    U -->|"over 10 MB, bad signature, bad duration"| E400["400 or 413 from Core"]
    U -->|"202"| UP["UPLOADED"]
    UP --> PR["PROCESSING"]
    PR --> SC["SCORED"]
    PR --> RR["REVIEW_REQUIRED"]
    PR --> F["FAILED"]
```

## 5. Two-replica WebSocket limitation

Consistent with the [Core API README](../../apps/api/core/README.md): `AttemptStatusChangedEvent` is published in memory and delivered by the replica that processed the attempt. With `core-a` and `core-b` behind the load balancer, a client connected to the other replica does not receive the frame. The client must therefore poll `GET /api/v1/attempts/{id}` as a fallback (for example every two seconds while the status is `UPLOADED` or `PROCESSING`). A shared pub/sub channel (for example Redis, already listed in Master §6 for "WebSocket coordination") is a follow-up, not part of Sprint 3 (`PLANIFICADO`; Master §13.2 S3-13).

## 6. Open points

- Product capture and upload screens: WP-102 (`PLANIFICADO`).
- Real speech-to-text provider: `PLANIFICADO`, provider ticket to be confirmed.
- Private cloud object storage instead of the local volume: `PLANIFICADO` (Master §6).
- End-to-end authenticated WebSocket evidence through the full ingress: pending QA.
