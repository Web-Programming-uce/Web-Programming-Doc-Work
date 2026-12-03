-- Synthetic Spanish (Free tier) challenge catalog for the Sprint 2 demo.
-- ON CONFLICT keeps the seed idempotent when core-a and core-b share one database.
INSERT INTO challenges (id, title, description, language, duration_seconds) VALUES
    ('intro', 'Preséntate', 'Presenta tus estudios, tus intereses y una meta personal.', 'ES', 60),
    ('project', 'Defiende tu proyecto', 'Explica el problema, la solución y el beneficio principal de un proyecto académico.', 'ES', 90),
    ('interview', 'Entrevista laboral', 'Explica tus fortalezas y ofrece un ejemplo concreto de una experiencia.', 'ES', 90)
ON CONFLICT (id) DO NOTHING;
