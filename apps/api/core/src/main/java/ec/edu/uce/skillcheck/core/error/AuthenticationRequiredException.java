package ec.edu.uce.skillcheck.core.error;

/**
 * The endpoint needs an authenticated subject but the request has none.
 */
public class AuthenticationRequiredException extends RuntimeException {

    public AuthenticationRequiredException() {
        super("Authentication is required.");
    }
}
