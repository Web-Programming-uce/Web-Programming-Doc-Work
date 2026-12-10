package ec.edu.uce.skillcheck.core.attempt.domain;

import java.util.UUID;

/**
 * Emitted every time the status of an attempt changes, so the real-time channel can notify the
 * owning user. {@code progress} is a percentage from 0 to 100.
 */
public record AttemptStatusChangedEvent(UUID attemptId, String userId, AttemptStatus status, int progress) {
}
