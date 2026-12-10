package ec.edu.uce.skillcheck.core.attempt.adapter.in.web;

import ec.edu.uce.skillcheck.core.attempt.domain.Attempt;
import java.time.Instant;
import java.util.UUID;

/**
 * Row of the attempt history page.
 */
public record AttemptSummaryResponse(
        UUID id,
        String challengeId,
        String language,
        String status,
        Integer durationMs,
        Instant createdAt) {

    static AttemptSummaryResponse from(Attempt attempt) {
        return new AttemptSummaryResponse(
                attempt.getId(),
                attempt.getChallengeId(),
                attempt.getLanguage(),
                attempt.getStatus().name(),
                attempt.getDurationMs(),
                attempt.getCreatedAt());
    }
}
