package ec.edu.uce.skillcheck.core.error;

/**
 * Client input that cannot be expressed with Bean Validation, for example an unsupported sort field.
 */
public class InvalidRequestException extends RuntimeException {

    public InvalidRequestException(String message) {
        super(message);
    }
}
