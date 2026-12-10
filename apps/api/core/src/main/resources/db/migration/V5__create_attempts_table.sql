-- Attempts of the oral challenge flow.
-- Audio is never stored in PostgreSQL: only the object key of the local storage adapter.
CREATE TABLE IF NOT EXISTS attempts (
    id               UUID         PRIMARY KEY,
    user_id          VARCHAR(64)  NOT NULL,
    challenge_id     VARCHAR(64)  NOT NULL,
    language         VARCHAR(2)   NOT NULL,
    status           VARCHAR(20)  NOT NULL,
    idempotency_key  UUID         NOT NULL,
    audio_object_key VARCHAR(255),
    duration_ms      INTEGER,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    expires_at       TIMESTAMPTZ  NOT NULL,
    CONSTRAINT fk_attempts_challenge FOREIGN KEY (challenge_id) REFERENCES challenges (id),
    CONSTRAINT uq_attempts_user_idempotency UNIQUE (user_id, idempotency_key),
    CONSTRAINT chk_attempts_language CHECK (language IN ('ES', 'EN')),
    CONSTRAINT chk_attempts_status CHECK (status IN
        ('CREATED', 'UPLOADED', 'PROCESSING', 'SCORED', 'REVIEW_REQUIRED', 'FAILED')),
    CONSTRAINT chk_attempts_duration_ms CHECK (duration_ms IS NULL OR duration_ms BETWEEN 1000 AND 180000)
);

CREATE INDEX IF NOT EXISTS idx_attempts_user_created ON attempts (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_attempts_status ON attempts (status);
CREATE INDEX IF NOT EXISTS idx_attempts_expires_at ON attempts (expires_at);
