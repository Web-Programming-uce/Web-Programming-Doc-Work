package ec.edu.uce.skillcheck.core.evaluation.application.port.out;

import java.time.Instant;
import java.util.UUID;

/**
 * Minimal read model of an attempt needed by the evaluation engine.
 */
public record AttemptSnapshot(
        UUID id,
        String userId,
        String language,
        String audioObjectKey,
        Integer durationMs,
        Instant leasedAt) {
}
