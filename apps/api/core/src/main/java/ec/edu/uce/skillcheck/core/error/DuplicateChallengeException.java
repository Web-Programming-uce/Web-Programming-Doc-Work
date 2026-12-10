package ec.edu.uce.skillcheck.core.error;

/**
 * A challenge with the same identifier already exists.
 */
public class DuplicateChallengeException extends RuntimeException {

    public DuplicateChallengeException(String id) {
        super("Challenge " + id + " already exists.");
    }
}
