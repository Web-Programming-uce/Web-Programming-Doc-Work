package ec.edu.uce.skillcheck.core.error;

/**
 * The billing payload or signature is not acceptable. The client always receives a generic message.
 */
public class InvalidWebhookException extends RuntimeException {

    public InvalidWebhookException(String message) {
        super(message);
    }
}
