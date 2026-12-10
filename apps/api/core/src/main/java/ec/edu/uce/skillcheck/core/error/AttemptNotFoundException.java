package ec.edu.uce.skillcheck.core.error;

/**
 * An attempt does not exist for the authenticated user. Someone else's attempt is reported as 404
 * so the API never discloses that it exists.
 */
public class AttemptNotFoundException extends RuntimeException {

    public AttemptNotFoundException(String id) {
        super("Attempt " + id + " was not found.");
    }
}
