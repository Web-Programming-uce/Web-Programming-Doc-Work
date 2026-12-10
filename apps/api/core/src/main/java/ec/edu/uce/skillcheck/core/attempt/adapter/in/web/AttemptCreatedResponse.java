package ec.edu.uce.skillcheck.core.attempt.adapter.in.web;

import ec.edu.uce.skillcheck.core.attempt.domain.Attempt;
import java.time.Instant;
import java.util.UUID;

/**
 * Exact body of {@code POST /api/v1/attempts}, shared with 201 and 200 idempotent replays.
 */
public record AttemptCreatedResponse(UUID id, String challengeId, String status, Instant createdAt) {

    static AttemptCreatedResponse from(Attempt attempt) {
        return new AttemptCreatedResponse(
                attempt.getId(), attempt.getChallengeId(), attempt.getStatus().name(), attempt.getCreatedAt());
    }
}
