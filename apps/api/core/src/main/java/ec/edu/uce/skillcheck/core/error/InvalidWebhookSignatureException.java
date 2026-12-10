package ec.edu.uce.skillcheck.core.error;

/**
 * Thrown by the webhook signature verifier; mapped to the same generic 400 as other invalid payloads.
 */
public class InvalidWebhookSignatureException extends InvalidWebhookException {

    public InvalidWebhookSignatureException() {
        super("The webhook signature is not valid.");
    }
}
