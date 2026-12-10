-- Per-user entitlement and preferences, keyed by the Keycloak subject (sub).
CREATE TABLE IF NOT EXISTS user_entitlements (
    user_id    VARCHAR(64) PRIMARY KEY,
    plan       VARCHAR(20) NOT NULL DEFAULT 'FREE',
    granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_user_entitlements_plan CHECK (plan IN ('FREE', 'DEMO_PREMIUM'))
);

CREATE TABLE IF NOT EXISTS user_preferences (
    user_id             VARCHAR(64) PRIMARY KEY,
    preferred_language  VARCHAR(2)  NOT NULL DEFAULT 'ES',
    audio_retention_days INTEGER     NOT NULL DEFAULT 7,
    weekly_report_opt_in BOOLEAN     NOT NULL DEFAULT FALSE,
    CONSTRAINT chk_user_preferences_language CHECK (preferred_language IN ('ES', 'EN')),
    CONSTRAINT chk_user_preferences_retention CHECK (audio_retention_days BETWEEN 1 AND 30)
);
