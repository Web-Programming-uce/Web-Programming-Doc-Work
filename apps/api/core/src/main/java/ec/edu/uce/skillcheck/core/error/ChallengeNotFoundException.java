package ec.edu.uce.skillcheck.core.error;

/**
 * The requested challenge does not exist (or is not readable).
 */
public class ChallengeNotFoundException extends RuntimeException {

    public ChallengeNotFoundException(String id) {
        super("Challenge " + id + " was not found.");
    }
}
