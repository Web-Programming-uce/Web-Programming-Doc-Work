-- V6 added this relationship only when V5 was installed first.
-- Restore it after a supported upgrade from databases initialized before WP-96.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'scores'::regclass AND conname = 'fk_scores_attempt'
    ) THEN
        ALTER TABLE scores
            ADD CONSTRAINT fk_scores_attempt FOREIGN KEY (attempt_id) REFERENCES attempts (id) ON DELETE CASCADE;
    END IF;
END
$$;
