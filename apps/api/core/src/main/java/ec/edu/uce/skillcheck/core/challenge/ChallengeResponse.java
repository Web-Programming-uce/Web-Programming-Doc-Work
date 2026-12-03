package ec.edu.uce.skillcheck.core.challenge;

/**
 * Public representation of a challenge, as defined by the Challenge schema in openapi.json.
 */
public record ChallengeResponse(
        String id,
        String title,
        String description,
        String language,
        Integer durationSeconds) {

    static ChallengeResponse from(Challenge challenge) {
        return new ChallengeResponse(
                challenge.getId(),
                challenge.getTitle(),
                challenge.getDescription(),
                challenge.getLanguage(),
                challenge.getDurationSeconds());
    }
}
