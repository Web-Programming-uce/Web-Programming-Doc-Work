package ec.edu.uce.skillcheck.core.evaluation.application;

import ec.edu.uce.skillcheck.core.attempt.domain.AttemptAudioUploadedEvent;
import ec.edu.uce.skillcheck.core.attempt.domain.AttemptStatus;
import ec.edu.uce.skillcheck.core.attempt.domain.AttemptStatusChangedEvent;
import ec.edu.uce.skillcheck.core.evaluation.application.port.out.AttemptSnapshot;
import ec.edu.uce.skillcheck.core.evaluation.application.port.out.ClarityEvaluatorPort;
import ec.edu.uce.skillcheck.core.evaluation.application.port.out.EvaluationRepository;
import ec.edu.uce.skillcheck.core.evaluation.application.port.out.ScoreRecord;
import ec.edu.uce.skillcheck.core.evaluation.application.port.out.SpeechToTextPort;
import ec.edu.uce.skillcheck.core.evaluation.domain.ClarityResult;
import ec.edu.uce.skillcheck.core.evaluation.domain.DurationScorer;
import ec.edu.uce.skillcheck.core.evaluation.domain.FillerDetector;
import ec.edu.uce.skillcheck.core.evaluation.domain.FillerResult;
import ec.edu.uce.skillcheck.core.evaluation.domain.FillerScorer;
import ec.edu.uce.skillcheck.core.evaluation.domain.RankMapper;
import ec.edu.uce.skillcheck.core.evaluation.domain.ScoreCalculator;
import ec.edu.uce.skillcheck.core.evaluation.domain.SpeechRank;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Orchestrates the evaluation of an uploaded attempt.
 *
 * <p>Safety rules: an empty transcript, fewer than 20 words or a confidence below 0.6 produce
 * {@code REVIEW_REQUIRED} and no score row; a provider failure produces {@code FAILED} and never an
 * invented score. Re-processing an attempt that already has a score is a no-op.</p>
 */
@Service
public class EvaluationService {

    private static final Logger log = LoggerFactory.getLogger(EvaluationService.class);

    private static final Duration UPLOAD_GRACE = Duration.ofSeconds(30);
    private static final Duration PROCESSING_LEASE = Duration.ofMinutes(5);
    private static final int RECOVERY_BATCH = 20;

    static final int MIN_WORDS = 20;
    static final double MIN_CONFIDENCE = 0.6;
    static final String PROMPT_VERSION = "v1";
    static final String RUBRIC_VERSION = "2026-12-08";
    static final String LLM_METHOD = "rule-based";

    private final EvaluationRepository repository;
    private final SpeechToTextPort speechToText;
    private final ClarityEvaluatorPort clarityEvaluator;
    private final FillerDetector fillerDetector;
    private final TipSelector tipSelector;
    private final ApplicationEventPublisher eventPublisher;

    public EvaluationService(
            EvaluationRepository repository,
            SpeechToTextPort speechToText,
            ClarityEvaluatorPort clarityEvaluator,
            FillerDetector fillerDetector,
            TipSelector tipSelector,
            ApplicationEventPublisher eventPublisher) {
        this.repository = repository;
        this.speechToText = speechToText;
        this.clarityEvaluator = clarityEvaluator;
        this.fillerDetector = fillerDetector;
        this.tipSelector = tipSelector;
        this.eventPublisher = eventPublisher;
    }

    @Async("evaluationExecutor")
    @EventListener
    public void onAudioUploaded(AttemptAudioUploadedEvent event) {
        if (event == null || event.attemptId() == null) {
            return;
        }
        evaluateIfClaimed(event.attemptId(), Instant.now().minus(PROCESSING_LEASE));
    }

    @Scheduled(fixedDelay = 30_000, initialDelay = 30_000)
    public void recoverPendingAttempts() {
        Instant now = Instant.now();
        Instant staleProcessingBefore = now.minus(PROCESSING_LEASE);
        for (UUID id : repository.findRecoverable(now.minus(UPLOAD_GRACE), staleProcessingBefore, RECOVERY_BATCH)) {
            evaluateIfClaimed(id, staleProcessingBefore);
        }
    }

    private void evaluateIfClaimed(UUID id, Instant staleProcessingBefore) {
        repository.claim(id, staleProcessingBefore).ifPresent(this::evaluateClaim);
    }

    private void evaluateClaim(AttemptSnapshot attempt) {
        publish(attempt, AttemptStatus.PROCESSING, 50);
        try {
            var existingScore = repository.findScore(attempt.id());
            if (existingScore.isPresent()) {
                finishScore(attempt, existingScore.get());
            } else if (attempt.audioObjectKey() == null || attempt.durationMs() == null) {
                finish(attempt, AttemptStatus.FAILED);
            } else {
                evaluate(attempt);
            }
        } catch (RuntimeException ex) {
            log.error("Evaluation did not complete for one attempt.");
            finish(attempt, AttemptStatus.FAILED);
        }
    }

    private void evaluate(AttemptSnapshot attempt) {
        SpeechToTextPort.SpeechToTextResult transcription =
                speechToText.transcribe(attempt.audioObjectKey(), attempt.language());

        if (isNotReliable(transcription)) {
            finish(attempt, AttemptStatus.REVIEW_REQUIRED);
            return;
        }

        FillerResult fillers = fillerDetector.detect(transcription.transcript());
        ClarityResult clarity = clarityEvaluator.evaluate(transcription.transcript());

        int durationScore = DurationScorer.score(attempt.durationMs());
        int fillerScore = FillerScorer.score(fillers.confirmedTotal(), fillers.wordCount());
        int clarityScore = ScoreCalculator.clarityScore(clarity);
        int total = ScoreCalculator.total(durationScore, fillerScore, clarityScore);
        SpeechRank rank = RankMapper.rankFor(total);
        String tip = tipSelector.select(
                attempt.language(), durationScore, fillerScore, clarityScore);

        ScoreRecord score = new ScoreRecord(
                attempt.id(),
                total,
                rank,
                durationScore,
                fillerScore,
                clarityScore,
                fillers.wordCount(),
                fillers.per100Words(),
                transcription.transcript(),
                tip,
                transcription.method(),
                LLM_METHOD,
                PROMPT_VERSION,
                RUBRIC_VERSION,
                fillers.confirmed(),
                clarity,
                Instant.now());

        finishScore(attempt, score);
    }

    private static boolean isNotReliable(SpeechToTextPort.SpeechToTextResult transcription) {
        return transcription == null
                || transcription.transcript() == null
                || transcription.transcript().isBlank()
                || transcription.wordCount() < MIN_WORDS
                || transcription.confidence() < MIN_CONFIDENCE;
    }

    private void finishScore(AttemptSnapshot attempt, ScoreRecord score) {
        if (repository.finishScore(attempt, score)) {
            publish(attempt, AttemptStatus.SCORED, 100);
        }
    }

    private void finish(AttemptSnapshot attempt, AttemptStatus status) {
        if (repository.finish(attempt, status)) {
            publish(attempt, status, 100);
        }
    }

    private void publish(AttemptSnapshot attempt, AttemptStatus status, int progress) {
        eventPublisher.publishEvent(new AttemptStatusChangedEvent(
                attempt.id(), attempt.userId(), status, progress));
    }
}
