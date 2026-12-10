package ec.edu.uce.skillcheck.core.attempt.application;

import ec.edu.uce.skillcheck.core.attempt.domain.Attempt;

/**
 * Result of creating an attempt. {@code created} distinguishes 201 from the idempotent 200 replay.
 */
public record CreatedAttempt(Attempt attempt, boolean created) {
}
