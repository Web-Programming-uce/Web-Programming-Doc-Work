package ec.edu.uce.skillcheck.core.attempt.adapter.in.web;

/**
 * Body of {@code POST /api/v1/attempts}.
 */
public record CreateAttemptRequest(String challengeId) {
}
