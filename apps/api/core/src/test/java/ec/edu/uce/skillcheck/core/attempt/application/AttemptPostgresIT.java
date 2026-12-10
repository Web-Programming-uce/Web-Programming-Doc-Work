package ec.edu.uce.skillcheck.core.attempt.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.junit.jupiter.api.Assertions.assertTimeoutPreemptively;

import ec.edu.uce.skillcheck.core.attempt.domain.AttemptStatus;
import ec.edu.uce.skillcheck.core.billing.BillingEvent;
import ec.edu.uce.skillcheck.core.billing.BillingService;
import ec.edu.uce.skillcheck.core.error.AttemptNotFoundException;
import ec.edu.uce.skillcheck.core.evaluation.application.EvaluationService;
import ec.edu.uce.skillcheck.core.user.Plan;
import ec.edu.uce.skillcheck.core.user.UserService;
import java.io.ByteArrayInputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/** Run explicitly against a disposable loopback PostgreSQL and audio directory. */
@SpringBootTest
class AttemptPostgresIT {

    private static final byte[] WEBM = {0x1A, 0x45, (byte) 0xDF, (byte) 0xA3, 1, 0, 0, 0, 0, 0, 0, 0};
    private static final String SCHEMA = "attempt_it_" + UUID.randomUUID().toString().replace("-", "");

    @Autowired
    private AttemptService attempts;

    @Autowired
    private EvaluationService evaluation;

    @Autowired
    private JdbcTemplate database;

    @Autowired
    private BillingService billing;

    @Autowired
    private UserService users;

    @DynamicPropertySource
    static void configure(DynamicPropertyRegistry properties) {
        String url = System.getenv("SKILLCHECK_TEST_POSTGRES_URL");
        if (url == null || !url.matches("jdbc:postgresql://127\\.0\\.0\\.1:[0-9]+/[a-zA-Z0-9_]+")) {
            throw new IllegalStateException("Provide a disposable loopback database via SKILLCHECK_TEST_POSTGRES_URL.");
        }
        String audioDirectory = System.getenv("SKILLCHECK_TEST_AUDIO_PATH");
        if (audioDirectory == null || !Files.isDirectory(Path.of(audioDirectory))) {
            throw new IllegalStateException("Provide a disposable audio directory via SKILLCHECK_TEST_AUDIO_PATH.");
        }
        properties.add("spring.datasource.url", () -> url + "?currentSchema=" + SCHEMA);
        properties.add("spring.datasource.username", () -> System.getenv("SKILLCHECK_TEST_POSTGRES_USER"));
        properties.add("spring.datasource.password", () -> System.getenv("SKILLCHECK_TEST_POSTGRES_PASSWORD"));
        properties.add("spring.flyway.schemas", () -> SCHEMA);
        properties.add("skillcheck.audio.storage-path", () -> audioDirectory);
        properties.add("skillcheck.environment", () -> "test");
    }

    @Test
    void serializesConcurrentUploadsAndRetainsTheOwnedScoreAfterExpiry() throws Exception {
        String user = UUID.randomUUID().toString();
        database.update("INSERT INTO user_preferences (user_id, audio_retention_days) VALUES (?, 2)", user);
        UUID key = UUID.randomUUID();
        UUID id = attempts.create(user, "intro", key).attempt().getId();
        assertThat(attempts.create(user, "intro", key).attempt().getId()).isEqualTo(id);
        CountDownLatch start = new CountDownLatch(1);

        try (var workers = Executors.newFixedThreadPool(2)) {
            var first = workers.submit(() -> uploadAfterSignal(start, user, id, 72_000));
            var second = workers.submit(() -> uploadAfterSignal(start, user, id, 78_000));
            start.countDown();
            assertThat(first.get(10, TimeUnit.SECONDS)).isIn(
                    AttemptStatus.UPLOADED, AttemptStatus.PROCESSING, AttemptStatus.SCORED);
            assertThat(second.get(10, TimeUnit.SECONDS)).isIn(
                    AttemptStatus.UPLOADED, AttemptStatus.PROCESSING, AttemptStatus.SCORED);
        }

        AttemptDetail detail = awaitScored(user, id);
        assertThat(detail.attempt().getDurationMs()).isIn(72_000, 78_000);
        assertThat(detail.attempt().getExpiresAt()).isBetween(
                Instant.now().plus(2, ChronoUnit.DAYS).minusSeconds(60),
                Instant.now().plus(2, ChronoUnit.DAYS));
        assertThat(detail.score().sttMethod()).isEqualTo("fake");
        assertThat(detail.score().transcript()).isNotBlank();
        assertThat(database.queryForObject("SELECT count(*) FROM scores WHERE attempt_id = ?", Integer.class, id))
                .isEqualTo(1);
        assertThatThrownBy(() -> attempts.getDetail("another-user", id))
                .isInstanceOf(AttemptNotFoundException.class);

        Path audioPath = Path.of(System.getenv("SKILLCHECK_TEST_AUDIO_PATH"));
        String objectKey = detail.attempt().getAudioObjectKey();
        try (var files = Files.list(audioPath.resolve("attempts"))) {
            assertThat(files.map(Path::getFileName).map(Path::toString).filter(name -> name.startsWith(id.toString())))
                    .containsExactly(Path.of(objectKey).getFileName().toString());
        }
        database.update("UPDATE attempts SET expires_at = now() - interval '1 minute' WHERE id = ?", id);
        assertThat(attempts.deleteExpiredAudio()).isGreaterThanOrEqualTo(1);
        assertThat(audioPath.resolve(objectKey)).doesNotExist();
        AttemptDetail expired = attempts.getDetail(user, id);
        assertThat(expired.attempt().getAudioObjectKey()).isNull();
        assertThat(expired.score()).isEqualTo(detail.score());
    }

    @Test
    void recoversAnExpiredProcessingLeaseAndCommitsTheScore() throws Exception {
        String user = UUID.randomUUID().toString();
        UUID id = attempts.create(user, "intro", UUID.randomUUID()).attempt().getId();
        Path audioDirectory = Path.of(System.getenv("SKILLCHECK_TEST_AUDIO_PATH"), "attempts");
        Files.createDirectories(audioDirectory);
        String name = id + "-recovery.webm";
        Path audio = Files.write(audioDirectory.resolve(name), WEBM);
        try {
            database.update("""
                    UPDATE attempts SET status = 'PROCESSING', duration_ms = 75000, audio_object_key = ?,
                    updated_at = now() - interval '10 minutes' WHERE id = ?
                    """, "attempts/" + name, id);
            evaluation.recoverPendingAttempts();
            assertThat(awaitScored(user, id).score().sttMethod()).isEqualTo("fake");
        } finally {
            Files.deleteIfExists(audio);
        }
    }

    @Test
    void sweepsOnlyOldGeneratedFilesWithoutDatabaseReferences() throws Exception {
        String user = UUID.randomUUID().toString();
        UUID key = UUID.randomUUID();
        UUID id = attempts.create(user, "intro", key).attempt().getId();
        AudioUploadCommand command = new AudioUploadCommand(
                "audio/webm", WEBM.length, WEBM, () -> new ByteArrayInputStream(WEBM), 75_000);
        attempts.uploadAudio(user, id, command);
        AttemptDetail detail = awaitScored(user, id);

        Path directory = Path.of(System.getenv("SKILLCHECK_TEST_AUDIO_PATH"), "attempts");
        Path retained = directory.resolve(Path.of(detail.attempt().getAudioObjectKey()).getFileName());
        Path abandoned = Files.write(directory.resolve(id + "-" + UUID.randomUUID() + ".webm"), WEBM);
        Path staged = Files.write(directory.resolve("." + id + "-" + UUID.randomUUID() + ".webm.tmp"), WEBM);
        Path recent = Files.write(directory.resolve(id + "-" + UUID.randomUUID() + ".webm"), WEBM);
        Path unrelated = Files.write(directory.resolve("unrelated-" + UUID.randomUUID() + ".webm"), WEBM);
        FileTime old = FileTime.from(Instant.now().minus(2, ChronoUnit.HOURS));
        for (Path path : List.of(retained, abandoned, staged, unrelated)) {
            Files.setLastModifiedTime(path, old);
        }

        try {
            attempts.deleteAbandonedUploads("");
            assertThat(retained).exists();
            assertThat(abandoned).doesNotExist();
            assertThat(staged).doesNotExist();
            assertThat(recent).exists();
            assertThat(unrelated).exists();
        } finally {
            for (Path path : List.of(retained, abandoned, staged, recent, unrelated)) {
                Files.deleteIfExists(path);
            }
        }
    }

    @Test
    void rollsBackTheBillingReceiptAndCanRetryTheGrant() {
        String eventId = UUID.randomUUID().toString();
        String user = UUID.randomUUID().toString();
        String type = "checkout.session.completed";
        assertThatThrownBy(() -> billing.process(new BillingEvent(
                eventId, type, false, new BillingEvent.Data("x".repeat(65)))))
                .isInstanceOf(DataAccessException.class);

        assertThat(database.queryForObject("SELECT count(*) FROM processed_events WHERE event_id = ?", Integer.class, eventId))
                .isZero();
        assertThat(billing.process(new BillingEvent(eventId, type, false, new BillingEvent.Data(user))))
                .isEqualTo("processed");
        assertThat(users.getMe(user, "synthetic@example.invalid", "Synthetic", List.of("USER")).entitlement())
                .isEqualTo(Plan.DEMO_PREMIUM.name());
        assertThat(billing.process(new BillingEvent(eventId, type, false, new BillingEvent.Data(user))))
                .isEqualTo("duplicate");
    }

    @Test
    void upgradesAHistoricalV7DatabaseWithoutEditingAppliedMigrations() throws Exception {
        Path migrations = Files.createTempDirectory("skillcheck-v7-migrations-");
        for (String migration : List.of(
                "V1__create_challenges_table.sql", "V2__seed_challenges.sql", "V3__extend_challenges.sql",
                "V4__create_user_tables.sql", "V6__create_scores_table.sql", "V7__create_processed_events.sql")) {
            try (var file = getClass().getResourceAsStream("/db/migration/" + migration)) {
                Files.copy(file, migrations.resolve(migration));
            }
        }
        String legacySchema = SCHEMA + "_v7";
        String url = System.getenv("SKILLCHECK_TEST_POSTGRES_URL") + "?currentSchema=" + legacySchema;
        String user = System.getenv("SKILLCHECK_TEST_POSTGRES_USER");
        String password = System.getenv("SKILLCHECK_TEST_POSTGRES_PASSWORD");

        String location = "filesystem:" + migrations.toAbsolutePath().toString().replace('\\', '/');
        Flyway legacy = Flyway.configure().dataSource(url, user, password).schemas(legacySchema)
                .locations(location).load();
        assertThat(legacy.migrate().migrationsExecuted).isEqualTo(6);
        assertThat(database.queryForObject("""
                SELECT count(*) FROM pg_constraint WHERE conrelid = CAST(? AS regclass) AND conname = 'fk_scores_attempt'
                """, Integer.class, legacySchema + ".scores")).isZero();
        assertThat(Flyway.configure().dataSource(url, user, password).schemas(legacySchema)
                .outOfOrder(true).load().migrate().migrationsExecuted).isEqualTo(2);
        assertThat(database.queryForObject("""
                SELECT count(*) FROM pg_constraint WHERE conrelid = CAST(? AS regclass) AND conname = 'fk_scores_attempt'
                """, Integer.class, legacySchema + ".scores")).isEqualTo(1);
    }

    private AttemptStatus uploadAfterSignal(CountDownLatch start, String user, UUID id, int duration)
            throws InterruptedException {
        if (!start.await(10, TimeUnit.SECONDS)) {
            throw new IllegalStateException("Concurrent upload fixture did not start.");
        }
        AudioUploadCommand command = new AudioUploadCommand(
                "audio/webm", WEBM.length, WEBM, () -> new ByteArrayInputStream(WEBM), duration);
        return attempts.uploadAudio(user, id, command).getStatus();
    }

    private AttemptDetail awaitScored(String user, UUID id) {
        return assertTimeoutPreemptively(Duration.ofSeconds(12), () -> {
            AttemptDetail detail;
            do {
                detail = attempts.getDetail(user, id);
                if (detail.attempt().getStatus() == AttemptStatus.SCORED) {
                    assertThat(detail.score()).isNotNull();
                    return detail;
                }
                assertThat(detail.attempt().getStatus()).isIn(AttemptStatus.UPLOADED, AttemptStatus.PROCESSING);
                Thread.sleep(25);
            } while (true);
        });
    }
}
