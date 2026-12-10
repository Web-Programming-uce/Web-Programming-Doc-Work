package ec.edu.uce.skillcheck.core.challenge;

/**
 * Public representation of a challenge, as defined by the Challenge schema in openapi.json.
 */
public record ChallengeResponse(
        String id,
        String title,
        String description,
        String language,
        Integer durationSeconds,
        Difficulty difficulty,
        Objective objective,
        boolean active) {

    static ChallengeResponse from(Challenge challenge) {
        return new ChallengeResponse(
                challenge.getId(),
                challenge.getTitle(),
                challenge.getDescription(),
                challenge.getLanguage(),
                challenge.getDurationSeconds(),
                challenge.getDifficulty(),
                challenge.getObjective(),
                challenge.isActive());
    }
}
