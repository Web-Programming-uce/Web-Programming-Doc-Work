package ec.edu.uce.skillcheck.core.error;

/**
 * The configured HMAC secret is missing, so webhooks cannot be verified yet.
 */
public class WebhookNotConfiguredException extends RuntimeException {

    public WebhookNotConfiguredException() {
        super("Billing webhooks are not configured.");
    }
}
