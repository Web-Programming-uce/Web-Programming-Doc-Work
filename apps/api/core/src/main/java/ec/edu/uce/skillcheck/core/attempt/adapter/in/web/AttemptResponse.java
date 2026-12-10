package ec.edu.uce.skillcheck.core.attempt.adapter.in.web;

import com.fasterxml.jackson.annotation.JsonInclude;
import ec.edu.uce.skillcheck.core.attempt.application.AttemptDetail;
import ec.edu.uce.skillcheck.core.attempt.domain.Attempt;
import java.time.Instant;
import java.util.UUID;

/** Owner-only attempt details. Audio storage identifiers never leave Core. */
public record AttemptResponse(
        UUID id,
        String challengeId,
        String language,
        String status,
        Integer durationMs,
        Instant createdAt,
        Instant updatedAt,
        Instant expiresAt,
        @JsonInclude(JsonInclude.Include.NON_NULL) ScoreResponse score) {

    static AttemptResponse from(AttemptDetail detail) {
        Attempt attempt = detail.attempt();
        return new AttemptResponse(
                attempt.getId(),
                attempt.getChallengeId(),
                attempt.getLanguage(),
                attempt.getStatus().name(),
                attempt.getDurationMs(),
                attempt.getCreatedAt(),
                attempt.getUpdatedAt(),
                attempt.getExpiresAt(),
                detail.score() == null ? null : ScoreResponse.from(detail.score(), attempt.getDurationMs()));
    }
}
