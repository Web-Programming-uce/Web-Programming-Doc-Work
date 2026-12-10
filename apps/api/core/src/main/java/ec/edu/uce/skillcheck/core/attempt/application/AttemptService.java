package ec.edu.uce.skillcheck.core.attempt.application;

import ec.edu.uce.skillcheck.core.attempt.application.port.out.AttemptPersistencePort;
import ec.edu.uce.skillcheck.core.attempt.application.port.out.AudioStoragePort;
import ec.edu.uce.skillcheck.core.attempt.application.port.out.AudioStoragePort.StaleUpload;
import ec.edu.uce.skillcheck.core.attempt.application.port.out.ChallengeCatalogPort;
import ec.edu.uce.skillcheck.core.attempt.domain.Attempt;
import ec.edu.uce.skillcheck.core.attempt.domain.AttemptAudioUploadedEvent;
import ec.edu.uce.skillcheck.core.attempt.domain.AttemptStatus;
import ec.edu.uce.skillcheck.core.attempt.domain.AudioFormat;
import ec.edu.uce.skillcheck.core.error.AttemptNotFoundException;
import ec.edu.uce.skillcheck.core.error.AuthenticationRequiredException;
import ec.edu.uce.skillcheck.core.error.InvalidAttemptException;
import ec.edu.uce.skillcheck.core.error.PremiumPracticeRequiredException;
import ec.edu.uce.skillcheck.core.evaluation.application.port.out.EvaluationRepository;
import ec.edu.uce.skillcheck.core.evaluation.application.port.out.ScoreRecord;
import ec.edu.uce.skillcheck.core.user.Plan;
import ec.edu.uce.skillcheck.core.user.UserService;
import java.io.IOException;
import java.io.InputStream;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Application service of the attempt module. It only talks to output ports and the event publisher.
 */
@Service
public class AttemptService {

    private static final Logger log = LoggerFactory.getLogger(AttemptService.class);

    static final long MAX_FILE_BYTES = 10L * 1024 * 1024;
    static final int MIN_DURATION_MS = 1_000;
    static final int MAX_DURATION_MS = 180_000;
    private static final int MAX_PAGE_SIZE = 50;
    private static final int ORPHAN_BATCH = 64;

    private final AttemptPersistencePort persistence;
    private final AudioStoragePort audioStorage;
    private final ChallengeCatalogPort challengeCatalog;
    private final ApplicationEventPublisher eventPublisher;
    private final UserService userService;
    private final EvaluationRepository evaluation;
    private final int defaultAudioRetentionDays;

    public AttemptService(
            AttemptPersistencePort persistence,
            AudioStoragePort audioStorage,
            ChallengeCatalogPort challengeCatalog,
            ApplicationEventPublisher eventPublisher,
            UserService userService,
            EvaluationRepository evaluation,
            @Value("${skillcheck.attempts.audio-retention-days:7}") int defaultAudioRetentionDays) {
        this.persistence = persistence;
        this.audioStorage = audioStorage;
        this.challengeCatalog = challengeCatalog;
        this.eventPublisher = eventPublisher;
        this.userService = userService;
        this.evaluation = evaluation;
        if (defaultAudioRetentionDays < 1 || defaultAudioRetentionDays > 30) {
            throw new IllegalArgumentException("ATTEMPT_AUDIO_RETENTION_DAYS must be between 1 and 30.");
        }
        this.defaultAudioRetentionDays = defaultAudioRetentionDays;
    }

    /**
     * Creates an attempt. Replaying the same {@code Idempotency-Key} for the same user returns the
     * original attempt with {@code created=false}; the unique constraint protects against races.
     *
     * <p>Deliberately not transactional: each repository call runs in its own transaction, so a
     * duplicate-key failure can be recovered by reading the winner row.</p>
     */
    public CreatedAttempt create(String userId, String challengeId, UUID idempotencyKey) {
        requireUser(userId);
        if (idempotencyKey == null) {
            throw new InvalidAttemptException("Idempotency-Key must be a valid UUID.");
        }
        if (challengeId == null || challengeId.isBlank()) {
            throw new InvalidAttemptException("challengeId is required.");
        }

        var existing = persistence.findByUserIdAndIdempotencyKey(userId, idempotencyKey);
        if (existing.isPresent()) {
            return new CreatedAttempt(existing.get(), false);
        }

        String language = challengeCatalog.findActiveLanguage(challengeId)
                .orElseThrow(() -> new InvalidAttemptException("challengeId is unknown."));
        requirePracticeEntitlement(userId, language);
        Attempt attempt = new Attempt(
                userId,
                challengeId,
                language,
                idempotencyKey,
                audioExpiry(userId));

        try {
            return new CreatedAttempt(persistence.save(attempt), true);
        } catch (DataIntegrityViolationException ex) {
            return persistence.findByUserIdAndIdempotencyKey(userId, idempotencyKey)
                    .map(winner -> new CreatedAttempt(winner, false))
                    .orElseThrow(() -> ex);
        }
    }

    @Transactional(readOnly = true)
    public AttemptDetail getDetail(String userId, UUID attemptId) {
        requireUser(userId);
        Attempt attempt = requireOwned(userId, attemptId);
        ScoreRecord score = attempt.getStatus() == AttemptStatus.SCORED
                ? evaluation.findScore(attemptId).orElse(null)
                : null;
        return new AttemptDetail(attempt, score);
    }

    @Transactional(readOnly = true)
    public Page<Attempt> list(
            String userId,
            String challengeId,
            String language,
            AttemptStatus status,
            int page,
            int size) {
        requireUser(userId);
        if (page < 0) {
            throw new InvalidAttemptException("page must be zero or greater.");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new InvalidAttemptException("size must be between 1 and " + MAX_PAGE_SIZE + ".");
        }
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return persistence.findByUserId(userId, challengeId, language, status, pageable);
    }

    /**
     * Stores the audio of a {@code CREATED} attempt and publishes the evaluation event after commit.
     */
    @Transactional
    public Attempt uploadAudio(String userId, UUID attemptId, AudioUploadCommand command) {
        requireUser(userId);
        // The database lock serializes ownership checks and first uploads across Core replicas.
        Attempt attempt = persistence.findOwnedForUpdate(userId, attemptId)
                .orElseThrow(() -> new AttemptNotFoundException(attemptId.toString()));
        if (attempt.getStatus() != AttemptStatus.CREATED) {
            return attempt;
        }

        requirePracticeEntitlement(userId, attempt.getLanguage());
        AudioFormat format = validate(command);
        Instant expiresAt = audioExpiry(userId);
        String key = "attempts/" + attemptId + "-" + UUID.randomUUID() + "." + format.extension();
        registerRollbackCleanup(key);

        try (InputStream content = command.content().open()) {
            audioStorage.store(key, content, command.size());
        } catch (IOException ex) {
            throw new AudioStorageException("The uploaded audio could not be read.", ex);
        }

        attempt.audioUploaded(key, command.durationMs(), expiresAt);
        Attempt saved = persistence.save(attempt);
        publishUploadedAfterCommit(attemptId);
        return saved;
    }

    /**
     * Deletes audio whose retention period elapsed. The attempt keeps its metadata and score.
     *
     * @return number of attempts whose audio was removed
     */
    @Transactional
    public int deleteExpiredAudio() {
        int removed = 0;
        for (Attempt attempt : persistence.findWithExpiredAudio(Instant.now())) {
            try {
                audioStorage.delete(attempt.getAudioObjectKey());
            } catch (RuntimeException ex) {
                // Generic message: object keys and file names must never be logged.
                log.warn("Could not delete the audio of one expired attempt; it will be retried.");
                continue;
            }
            attempt.detachAudio();
            persistence.save(attempt);
            removed++;
        }
        return removed;
    }

    /**
     * Reconciles generated upload files left behind by a stopped replica. The upload lock
     * makes each decision against the committed row before removing an unreferenced file.
     */
    @Transactional
    public String deleteAbandonedUploads(String afterKey) {
        Instant staleBefore = Instant.now().minus(1, ChronoUnit.HOURS);
        List<StaleUpload> candidates = audioStorage.findStaleUploads(staleBefore, afterKey, ORPHAN_BATCH);
        for (StaleUpload candidate : candidates.stream()
                .sorted(Comparator.comparing(upload -> upload.attemptId().toString())).toList()) {
            if (persistence.findForUpdate(candidate.attemptId())
                    .map(attempt -> candidate.key().equals(attempt.getAudioObjectKey())).orElse(false)) {
                continue;
            }
            try {
                audioStorage.delete(candidate.key());
            } catch (RuntimeException ex) {
                log.warn("Could not remove an abandoned audio upload; it will be retried.");
            }
        }
        return candidates.size() == ORPHAN_BATCH ? candidates.getLast().key() : "";
    }

    private Attempt requireOwned(String userId, UUID attemptId) {
        if (attemptId == null) {
            throw new AttemptNotFoundException("null");
        }
        return persistence.findById(attemptId)
                .filter(attempt -> attempt.getUserId().equals(userId))
                .orElseThrow(() -> new AttemptNotFoundException(attemptId.toString()));
    }

    private void requirePracticeEntitlement(String userId, String language) {
        if ("EN".equals(language) && userService.planFor(userId) != Plan.DEMO_PREMIUM) {
            throw new PremiumPracticeRequiredException();
        }
    }

    private Instant audioExpiry(String userId) {
        int retentionDays = userService.audioRetentionDays(userId).orElse(defaultAudioRetentionDays);
        return Instant.now().plus(retentionDays, ChronoUnit.DAYS);
    }

    private void registerRollbackCleanup(String key) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCompletion(int status) {
                    if (status == STATUS_ROLLED_BACK) {
                        try {
                            audioStorage.delete(key);
                        } catch (RuntimeException ex) {
                            log.warn("Could not clean up an audio upload after rollback.");
                        }
                    }
                }
            });
        }
    }

    private static void requireUser(String userId) {
        if (userId == null || userId.isBlank()) {
            throw new AuthenticationRequiredException();
        }
    }

    private static AudioFormat validate(AudioUploadCommand command) {
        if (command == null || command.size() <= 0) {
            throw new InvalidAttemptException("The audio file is required.");
        }
        if (command.size() > MAX_FILE_BYTES) {
            throw new InvalidAttemptException("The audio file must be 10 MB or smaller.");
        }
        if (command.durationMs() == null) {
            throw new InvalidAttemptException("durationMs is required.");
        }
        if (command.durationMs() < MIN_DURATION_MS || command.durationMs() > MAX_DURATION_MS) {
            throw new InvalidAttemptException("durationMs must be between 1000 and 180000.");
        }

        AudioFormat format = AudioFormat.detect(command.header())
                .orElseThrow(() -> new InvalidAttemptException("Unsupported audio format."));
        if (!format.acceptsContentType(command.contentType())) {
            throw new InvalidAttemptException("The declared Content-Type does not match the audio format.");
        }
        return format;
    }

    private void signalEvaluation(UUID attemptId) {
        try {
            eventPublisher.publishEvent(new AttemptAudioUploadedEvent(attemptId));
        } catch (TaskRejectedException ex) {
            log.warn("Evaluation executor is busy; a pending attempt will be recovered.");
        }
    }

    private void publishUploadedAfterCommit(UUID attemptId) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    signalEvaluation(attemptId);
                }
            });
        } else {
            signalEvaluation(attemptId);
        }
    }
}
