-- Challenge catalog. Durations follow the 60-90 second oral challenge rule.
CREATE TABLE IF NOT EXISTS challenges (
    id               VARCHAR(64)  PRIMARY KEY,
    title            VARCHAR(200) NOT NULL,
    description      TEXT         NOT NULL,
    language         VARCHAR(8)   NOT NULL,
    duration_seconds INTEGER      NOT NULL,
    CONSTRAINT chk_challenges_duration_seconds CHECK (duration_seconds BETWEEN 60 AND 90)
);
