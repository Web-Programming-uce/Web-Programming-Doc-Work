-- Idempotency of signed billing webhooks.
CREATE TABLE IF NOT EXISTS processed_events (
    event_id    VARCHAR(128) PRIMARY KEY,
    type        VARCHAR(100) NOT NULL,
    received_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);
