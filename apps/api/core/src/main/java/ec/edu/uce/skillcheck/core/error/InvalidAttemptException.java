package ec.edu.uce.skillcheck.core.error;

/**
 * The request cannot be applied to the attempt, for example an invalid audio file or a status that
 * does not accept an upload.
 */
public class InvalidAttemptException extends RuntimeException {

    public InvalidAttemptException(String message) {
        super(message);
    }
}
