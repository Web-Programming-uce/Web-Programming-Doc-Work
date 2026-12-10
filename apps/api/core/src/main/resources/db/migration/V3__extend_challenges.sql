-- Extend the challenge catalog with difficulty, objective, soft-delete and timestamps.
-- Existing Spanish rows keep their content; only the new columns are populated.
ALTER TABLE challenges
    ADD COLUMN difficulty VARCHAR(10) NOT NULL DEFAULT 'EASY',
    ADD COLUMN objective VARCHAR(20) NOT NULL DEFAULT 'PRESENTATION',
    ADD COLUMN active BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

ALTER TABLE challenges
    ADD CONSTRAINT chk_challenges_language CHECK (language IN ('ES', 'EN')),
    ADD CONSTRAINT chk_challenges_difficulty CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD')),
    ADD CONSTRAINT chk_challenges_objective CHECK (objective IN ('PRESENTATION', 'INTERVIEW', 'GROUP'));

UPDATE challenges SET difficulty = 'EASY', objective = 'PRESENTATION' WHERE id = 'intro';
UPDATE challenges SET difficulty = 'MEDIUM', objective = 'PRESENTATION' WHERE id = 'project';
UPDATE challenges SET difficulty = 'MEDIUM', objective = 'INTERVIEW' WHERE id = 'interview';

-- English demo catalog. Idempotent so both replicas can run the same migration.
INSERT INTO challenges (id, title, description, language, duration_seconds, difficulty, objective, active)
VALUES ('intro-en', 'Introduce yourself',
        'Present your studies, your interests and one personal goal.', 'EN', 60, 'EASY', 'PRESENTATION', TRUE),
       ('interview-en', 'Job interview',
        'Explain your strengths and give one concrete example from your experience.', 'EN', 90, 'MEDIUM', 'INTERVIEW', TRUE)
ON CONFLICT (id) DO NOTHING;
