package ec.edu.uce.skillcheck.core.billing;

/**
 * Body returned by {@code POST /api/v1/webhooks/billing}.
 */
public record WebhookResult(String status) {
}
