package ec.edu.uce.skillcheck.core.evaluation.application.port.out;

import ec.edu.uce.skillcheck.core.attempt.domain.AttemptStatus;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Output port of the evaluation engine. It hides the fact that attempts already exist in the
 * attempt module and that scores live in their own table.
 */
public interface EvaluationRepository {

    Optional<AttemptSnapshot> claim(UUID attemptId, Instant staleProcessingBefore);

    List<UUID> findRecoverable(Instant uploadedBefore, Instant processingBefore, int limit);

    boolean finish(AttemptSnapshot attempt, AttemptStatus status);

    boolean finishScore(AttemptSnapshot attempt, ScoreRecord score);

    Optional<ScoreRecord> findScore(UUID attemptId);
}
