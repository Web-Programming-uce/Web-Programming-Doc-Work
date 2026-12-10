BEGIN;
CREATE SCHEMA IF NOT EXISTS bi_sandbox;
SET LOCAL search_path TO bi_sandbox;

-- Challenge catalog. Durations follow the 60-90 second oral challenge rule.
CREATE TABLE IF NOT EXISTS challenges (
    id               VARCHAR(64)  PRIMARY KEY,
    title            VARCHAR(200) NOT NULL,
    description      TEXT         NOT NULL,
    language         VARCHAR(8)   NOT NULL,
    duration_seconds INTEGER      NOT NULL,
    difficulty VARCHAR(10) NOT NULL DEFAULT 'EASY',
    objective VARCHAR(20) NOT NULL DEFAULT 'PRESENTATION',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_challenges_language CHECK (language IN ('ES', 'EN')),
    CONSTRAINT chk_challenges_difficulty CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD')),
    CONSTRAINT chk_challenges_objective CHECK (objective IN ('PRESENTATION', 'INTERVIEW', 'GROUP')),
    CONSTRAINT chk_challenges_duration_seconds CHECK (duration_seconds BETWEEN 60 AND 90)
);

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

-- Scores produced by the evaluation engine.
-- One row per attempt; the detailed filler and clarity evidence is stored as JSON text so the
-- results endpoint can rebuild the contract Score object without extra tables.
CREATE TABLE IF NOT EXISTS scores (
    attempt_id             UUID         PRIMARY KEY,
    total                  INTEGER      NOT NULL,
    rank                   VARCHAR(20)  NOT NULL,
    duration_score         INTEGER      NOT NULL,
    filler_score           INTEGER      NOT NULL,
    clarity_score          INTEGER      NOT NULL,
    word_count             INTEGER      NOT NULL,
    fillers_per_100        NUMERIC(7,2) NOT NULL,
    transcript             TEXT         NOT NULL,
    tip                    TEXT         NOT NULL,
    stt_method             VARCHAR(64)  NOT NULL,
    llm_method             VARCHAR(64)  NOT NULL,
    prompt_version         VARCHAR(32)  NOT NULL,
    rubric_version         VARCHAR(32)  NOT NULL,
    fillers_confirmed_json TEXT         NOT NULL,
    clarity_json           TEXT         NOT NULL,
    created_at             TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT fk_scores_attempt FOREIGN KEY (attempt_id) REFERENCES attempts(id) ON DELETE CASCADE,
    CONSTRAINT chk_scores_total CHECK (total BETWEEN 0 AND 100),
    CONSTRAINT chk_scores_rank CHECK (rank IN
        ('IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND'))
);

CREATE INDEX IF NOT EXISTS idx_scores_created_at ON scores (created_at DESC);

INSERT INTO challenges (id,title,description,language,duration_seconds,difficulty,objective,active) VALUES
 ('es','Presentación','Synthetic practice','ES',75,'EASY','PRESENTATION',true),
 ('en','Interview','Synthetic practice','EN',90,'MEDIUM','INTERVIEW',true)
ON CONFLICT DO NOTHING;
WITH sample AS (
 SELECT i, CASE WHEN i%7<3 THEN 'en' ELSE 'es' END AS challenge,
 (ARRAY['CREATED','UPLOADED','PROCESSING','REVIEW_REQUIRED','FAILED','SCORED','SCORED','SCORED','SCORED','SCORED'])[1+(i/30+i%30)%10] AS state,
 current_date-(i%30) + (i/30)*interval '1 hour' AS stamp
 FROM generate_series(0,299) i
)
INSERT INTO attempts SELECT md5('attempt'||i)::uuid,'learner-'||(i%61),challenge,upper(challenge),state,
 md5('key'||i)::uuid,CASE WHEN state<>'CREATED' THEN 'synthetic/'||i END,
 CASE WHEN state<>'CREATED' THEN 60000+(i*349)%30001 END,stamp,stamp+interval '1 minute',stamp+interval '30 days'
FROM sample ON CONFLICT DO NOTHING;
WITH parts AS (
 SELECT id,created_at,get_byte(uuid_send(id),0)%31 AS d,get_byte(uuid_send(id),1)%41 AS f,
 get_byte(uuid_send(id),2)%31 AS c FROM attempts WHERE status='SCORED'
), graded AS (SELECT *,d+f+c AS points FROM parts)
INSERT INTO scores SELECT id,points,CASE WHEN points<20 THEN 'IRON' WHEN points<40 THEN 'BRONZE'
 WHEN points<60 THEN 'SILVER' WHEN points<75 THEN 'GOLD' WHEN points<90 THEN 'PLATINUM' ELSE 'DIAMOND' END,
 d,f,c,120+d,round((40-f)/4.0,2),'Synthetic example','Practice your closing','fake','fake','demo','v1','[]','{}',created_at+interval '1 minute'
FROM graded ON CONFLICT DO NOTHING;
COMMIT;
