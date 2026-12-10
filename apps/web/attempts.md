# WP-102 attempt integration

The recording workflow submits POST /api/v1/attempts with a UUID Idempotency-Key, then PUT /api/v1/attempts/{id}/audio with multipart file and durationMs. It preserves the logical attempt when the same recording is retried. It checks the owned detail before re-uploading after an ambiguous response. The backend currently restricts uploads to CREATED attempts. Safe concurrent upload semantics remain a WP-96 concern.

The results page uses GET /api/v1/attempts/{id} and listens on /ws/attempts using the first-message auth contract. REST polls every two seconds during processing because delivery is replica-local and authentication has no acknowledgement. The Gateway and load-balancer configs define an upgrade route. Web ingress and live upgrade verification are separate. History uses GET /api/v1/attempts with zero-based paging, language and status.

The current Core attempt DTO omits the persisted score, rank, transcript and breakdown. WP-96 and WP-97 need to agree on the owner-scoped result payload and redaction behavior. The UI shows measured duration when returned and unavailable states for the missing data. No frontend score is computed.
